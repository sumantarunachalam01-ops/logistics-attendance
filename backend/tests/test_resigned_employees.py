import os
import sys
import unittest
from contextlib import contextmanager
from unittest.mock import patch, MagicMock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app
from app import db as db_mod
from app.services.auth_service import generate_token
from app.routes import employee_routes, sales_routes, report_routes
from app.middleware import auth as auth_mod


class TestResignedEmployees(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch.object(db_mod, 'ensure_overtime_schema', return_value=None), \
             patch.object(db_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(db_mod, 'ensure_resignation_schema', return_value=None):
            cls.app = create_app()
            cls.app.config['TESTING'] = True
            cls.client = cls.app.test_client()

        cls.admin_token = generate_token(user_id=1, role='ADMIN', email='admin@ssl.com', employee_id=1, full_name='Admin')
        cls.staff_token = generate_token(user_id=2, role='STAFF', email='staff@ssl.com', employee_id=2, full_name='Staff')

        cls.users_by_id = {
            1: {'id': 1, 'email': 'admin@ssl.com', 'role': 'ADMIN', 'is_active': 1, 'employee_id': 1, 'employee_code': 'ADM-01', 'full_name': 'Admin', 'department': 'Admin', 'designation': 'Director', 'is_sales_person': 0},
            2: {'id': 2, 'email': 'staff@ssl.com', 'role': 'STAFF', 'is_active': 1, 'employee_id': 2, 'employee_code': 'EMP-02', 'full_name': 'Staff', 'department': 'Ops', 'designation': 'Exec', 'is_sales_person': 0},
        }

    def _auth_header(self, token):
        return {'Authorization': f'Bearer {token}'}

    def _mock_auth_lookup(self, sql, params=None):
        if params and len(params) == 1:
            return dict(self.users_by_id[params[0]]) if params[0] in self.users_by_id else None
        return None

    def _make_fake_cursor_ctx(self, executed):
        @contextmanager
        def fake_ctx(commit=False):
            cursor = MagicMock()
            cursor.execute.side_effect = lambda sql, params=None: executed.append((sql, params))
            yield cursor
        return fake_ctx

    def test_01_routes_registered(self):
        rules = {r.rule for r in self.app.url_map.iter_rules()}
        self.assertIn('/api/employees/<int:emp_id>/resign', rules)
        self.assertIn('/api/employees/<int:emp_id>/reinstate', rules)

    def test_02_resignation_schema_strictly_additive(self):
        executed_sql = []
        orig_flag = db_mod._resignation_schema_initialized
        db_mod._resignation_schema_initialized = False
        try:
            with patch.object(db_mod, 'execute', side_effect=lambda sql, params=None: executed_sql.append(sql)):
                db_mod.ensure_resignation_schema()
        finally:
            db_mod._resignation_schema_initialized = orig_flag

        self.assertEqual(len(executed_sql), 1)
        upper = executed_sql[0].upper()
        self.assertIn('CREATE TABLE IF NOT EXISTS RESIGNED_EMPLOYEES', upper)
        for forbidden in ('DROP TABLE', 'DELETE FROM', 'TRUNCATE ', 'UPDATE ', 'ALTER TABLE'):
            self.assertNotIn(forbidden, upper)

    def test_03_rbac_blocks_staff(self):
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'ensure_resignation_schema', return_value=None):
            r1 = self.client.put('/api/employees/2/resign', headers=self._auth_header(self.staff_token))
            r2 = self.client.put('/api/employees/2/reinstate', headers=self._auth_header(self.staff_token))
            self.assertEqual(r1.status_code, 403)
            self.assertEqual(r2.status_code, 403)

    def test_04_admin_cannot_resign_self(self):
        self_emp = {'id': 1, 'user_id': 1, 'full_name': 'Admin', 'employee_code': 'ADM-01', 'role': 'ADMIN'}
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(employee_routes, 'query_one', return_value=self_emp):
            res = self.client.put('/api/employees/1/resign', headers=self._auth_header(self.admin_token))
            self.assertEqual(res.status_code, 400)

    def test_05_resign_preserves_all_records_no_delete(self):
        target_emp = {'id': 22, 'user_id': 22, 'full_name': 'B. Murali', 'employee_code': 'SSL022', 'role': 'STAFF'}
        executed = []
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(employee_routes, 'query_one', return_value=target_emp), \
             patch.object(employee_routes, 'get_db_cursor', side_effect=self._make_fake_cursor_ctx(executed)), \
             patch.object(employee_routes, 'log_audit', return_value=None):
            res = self.client.put(
                '/api/employees/22/resign',
                json={'resigned_date': '2026-09-18', 'reason': 'Resigned'},
                headers=self._auth_header(self.admin_token)
            )
            self.assertEqual(res.status_code, 200)
            body = res.get_json()
            self.assertTrue(body['success'])
            self.assertTrue(body['data']['is_resigned'])
            self.assertEqual(body['data']['resigned_date'], '2026-09-18')

        all_sql = '\n'.join(sql for sql, _ in executed).upper()
        self.assertIn('INSERT INTO RESIGNED_EMPLOYEES', all_sql)
        self.assertIn("SET STATUS = 'INACTIVE'", all_sql)
        self.assertIn('SET IS_ACTIVE = 0', all_sql)
        self.assertNotIn('DELETE ', all_sql)

    def test_06_edit_employee_does_not_reactivate_resigned(self):
        target_emp = {'id': 22, 'user_id': 22, 'email': 'murali@ssl.com'}
        executed = []
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'query_one', return_value=target_emp), \
             patch.object(employee_routes, 'get_db_cursor', side_effect=self._make_fake_cursor_ctx(executed)), \
             patch.object(employee_routes, 'log_audit', return_value=None):
            res = self.client.put(
                '/api/employees/22',
                json={'full_name': 'B. Murali', 'phone': '9789071373', 'email': 'murali@ssl.com', 'department': 'Operations', 'designation': 'Asst. Manager'},
                headers=self._auth_header(self.admin_token)
            )
            self.assertEqual(res.status_code, 200)

        all_sql = '\n'.join(sql for sql, _ in executed).upper()
        self.assertNotIn("STATUS = 'ACTIVE'", all_sql)
        self.assertNotIn('IS_ACTIVE = 1', all_sql)

    def test_07_reinstate_employee(self):
        target_emp = {'id': 22, 'user_id': 22, 'full_name': 'B. Murali', 'employee_code': 'SSL022'}
        executed = []
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(employee_routes, 'query_one', return_value=target_emp), \
             patch.object(employee_routes, 'get_db_cursor', side_effect=self._make_fake_cursor_ctx(executed)), \
             patch.object(employee_routes, 'log_audit', return_value=None):
            res = self.client.put('/api/employees/22/reinstate', headers=self._auth_header(self.admin_token))
            self.assertEqual(res.status_code, 200)
            self.assertFalse(res.get_json()['data']['is_resigned'])

        all_sql = '\n'.join(sql for sql, _ in executed).upper()
        self.assertIn('DELETE FROM RESIGNED_EMPLOYEES', all_sql)
        self.assertIn("SET STATUS = 'ACTIVE'", all_sql)
        self.assertIn('SET IS_ACTIVE = 1', all_sql)

    def test_08_sales_employees_separates_active_and_past(self):
        rows = [
            {'id': 20, 'employee_code': 'SSL020', 'full_name': 'Active Sales', 'is_sales_person': 1, 'is_resigned': 0, 'total_checkins': 5, 'today_checkins': 1, 'active_visits': 0},
            {'id': 22, 'employee_code': 'SSL022', 'full_name': 'Past Sales', 'is_sales_person': 1, 'is_resigned': 1, 'resigned_date': '2026-09-18', 'total_checkins': 12, 'today_checkins': 0, 'active_visits': 0},
        ]
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(sales_routes, 'query_all', return_value=rows):
            res = self.client.get('/api/sales/employees', headers=self._auth_header(self.admin_token))
            self.assertEqual(res.status_code, 200)
            data = res.get_json()['data']
            self.assertEqual(data['total'], 1)
            self.assertEqual(data['past_total'], 1)
            self.assertEqual(data['employees'][0]['employee_code'], 'SSL020')
            self.assertEqual(data['past_employees'][0]['employee_code'], 'SSL022')

    def test_09_monthly_report_includes_past_records_and_csv(self):
        rows = [
            {'employee_id': 20, 'employee_code': 'SSL020', 'full_name': 'Active Emp', 'department': 'Ops', 'designation': 'Exec', 'is_resigned': 0, 'resigned_date': None, 'present_days': 20, 'absent_days': 2, 'leave_days': 0, 'half_days': 0, 'total_work_minutes': 9600, 'total_ot_minutes': 120},
            {'employee_id': 22, 'employee_code': 'SSL022', 'full_name': 'Past Emp', 'department': 'Ops', 'designation': 'Asst', 'is_resigned': 1, 'resigned_date': '2026-09-18', 'present_days': 14, 'absent_days': 0, 'leave_days': 0, 'half_days': 0, 'total_work_minutes': 6720, 'total_ot_minutes': 0},
        ]
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(report_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(report_routes, 'query_all', return_value=[dict(r) for r in rows]):
            res = self.client.get('/api/reports/monthly?month=2026-09', headers=self._auth_header(self.admin_token))
            self.assertEqual(res.status_code, 200)
            data = res.get_json()['data']
            self.assertEqual(len(data['records']), 1)
            self.assertEqual(len(data['past_records']), 1)
            self.assertEqual(data['past_records'][0]['employee_code'], 'SSL022')

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(report_routes, 'ensure_resignation_schema', return_value=None), \
             patch.object(report_routes, 'query_all', return_value=[dict(r) for r in rows]):
            res_csv = self.client.get('/api/reports/monthly?month=2026-09&status=INACTIVE&format=csv', headers=self._auth_header(self.admin_token))
            self.assertEqual(res_csv.status_code, 200)
            csv_text = res_csv.get_data(as_text=True)
            self.assertIn('SSL022', csv_text)
            self.assertNotIn('SSL020', csv_text)


if __name__ == '__main__':
    unittest.main()

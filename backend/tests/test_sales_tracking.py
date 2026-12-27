import io
import os
import sys
import base64
import unittest
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from unittest.mock import patch
from PIL import Image

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app
from app import db as db_mod
from app.services.auth_service import generate_token
from app.config import Config
from app.routes import sales_routes, employee_routes
from app.middleware import auth as auth_mod


def make_test_jpeg_bytes(color=(37, 99, 235), size=(64, 64)):
    img = Image.new('RGB', size, color)
    buf = io.BytesIO()
    img.save(buf, format='JPEG')
    return buf.getvalue()


class TestSalesTrackingModule(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Mock DB schema checks so no real DB is required or altered during tests
        with patch.object(db_mod, 'ensure_overtime_schema', return_value=None), \
             patch.object(db_mod, 'ensure_sales_schema', return_value=None):
            cls.app = create_app()
            cls.app.config['TESTING'] = True
            cls.client = cls.app.test_client()

        cls.admin_token = generate_token(user_id=1, role='ADMIN', email='admin@ssl.com', employee_id=1, full_name='Admin')
        cls.sales_token = generate_token(user_id=2, role='STAFF', email='sales@ssl.com', employee_id=2, full_name='Sales One')
        cls.sales2_token = generate_token(user_id=3, role='STAFF', email='sales2@ssl.com', employee_id=3, full_name='Sales Two')
        cls.regular_token = generate_token(user_id=4, role='STAFF', email='staff@ssl.com', employee_id=4, full_name='Regular Staff')

        cls.users_by_id = {
            1: {'id': 1, 'email': 'admin@ssl.com', 'role': 'ADMIN', 'is_active': 1, 'employee_id': 1, 'employee_code': 'ADM-01', 'full_name': 'Admin', 'department': 'Admin', 'designation': 'Director', 'is_sales_person': 0},
            2: {'id': 2, 'email': 'sales@ssl.com', 'role': 'STAFF', 'is_active': 1, 'employee_id': 2, 'employee_code': 'SLS-01', 'full_name': 'Sales One', 'department': 'Sales', 'designation': 'Executive', 'is_sales_person': 1},
            3: {'id': 3, 'email': 'sales2@ssl.com', 'role': 'STAFF', 'is_active': 1, 'employee_id': 3, 'employee_code': 'SLS-02', 'full_name': 'Sales Two', 'department': 'Sales', 'designation': 'Executive', 'is_sales_person': 1},
            4: {'id': 4, 'email': 'staff@ssl.com', 'role': 'STAFF', 'is_active': 1, 'employee_id': 4, 'employee_code': 'EMP-04', 'full_name': 'Regular Staff', 'department': 'Ops', 'designation': 'Operator', 'is_sales_person': 0},
        }

    def _auth_header(self, token):
        return {'Authorization': f'Bearer {token}'}

    def _mock_auth_lookup(self, sql, params=None):
        if params and len(params) == 1:
            return dict(self.users_by_id[params[0]]) if params[0] in self.users_by_id else None
        return None

    def test_01_existing_and_new_routes_registered(self):
        rules = {r.rule for r in self.app.url_map.iter_rules()}
        # Existing core routes remain untouched
        self.assertIn('/api/attendance/start', rules)
        self.assertIn('/api/attendance/end', rules)
        self.assertIn('/api/attendance/today', rules)
        self.assertIn('/api/attendance/selfie/<filename>', rules)
        self.assertIn('/api/employees', rules)
        # New sales routes added
        self.assertIn('/api/employees/<int:emp_id>/sales-role', rules)
        self.assertIn('/api/sales/check-in', rules)
        self.assertIn('/api/sales/check-out', rules)
        self.assertIn('/api/sales/my-checkins', rules)
        self.assertIn('/api/sales/employees', rules)
        self.assertIn('/api/sales/checkins', rules)
        self.assertIn('/api/sales/checkins/<int:checkin_id>', rules)
        self.assertIn('/api/sales/photo/<filename>', rules)

    def test_02_schema_migration_is_strictly_additive(self):
        executed_sql = []
        orig_flag = db_mod._sales_schema_initialized
        db_mod._sales_schema_initialized = False
        try:
            with patch.object(db_mod, 'execute', side_effect=lambda sql, params=None: executed_sql.append(sql)), \
                 patch.object(db_mod, 'query_all', return_value=[]), \
                 patch.object(db_mod, 'ensure_selfie_table', return_value=None):
                db_mod.ensure_sales_schema()
        finally:
            db_mod._sales_schema_initialized = orig_flag

        self.assertGreaterEqual(len(executed_sql), 2)
        joined = '\n'.join(executed_sql).upper()
        self.assertIn('CREATE TABLE IF NOT EXISTS SALES_PERSONS', joined)
        self.assertIn('CREATE TABLE IF NOT EXISTS SALES_CHECKINS', joined)
        for forbidden in ('DROP TABLE', 'DELETE FROM', 'TRUNCATE ', 'UPDATE '):
            self.assertNotIn(forbidden, joined)
        # Ensure any ALTER TABLE only adds columns to the new sales_checkins table (never employees/attendance)
        for sql in executed_sql:
            if 'ALTER TABLE' in sql.upper():
                self.assertIn('ALTER TABLE SALES_CHECKINS ADD COLUMN', sql.upper())

    def test_03_regular_staff_cannot_toggle_sales_role_or_access_sales(self):
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None):
            res1 = self.client.put('/api/employees/4/sales-role', json={'is_sales_person': True}, headers=self._auth_header(self.regular_token))
            self.assertEqual(res1.status_code, 403)

            res2 = self.client.post('/api/sales/check-in', json={'latitude': 13.08, 'longitude': 80.27}, headers=self._auth_header(self.regular_token))
            self.assertEqual(res2.status_code, 403)

            res3 = self.client.get('/api/sales/my-checkins', headers=self._auth_header(self.regular_token))
            self.assertEqual(res3.status_code, 403)

            res4 = self.client.get('/api/sales/employees', headers=self._auth_header(self.regular_token))
            self.assertEqual(res4.status_code, 403)

            res5 = self.client.get('/api/sales/checkins', headers=self._auth_header(self.sales_token))
            self.assertEqual(res5.status_code, 403)

    def test_04_admin_assign_and_remove_sales_role(self):
        exec_calls = []

        def fake_emp_query_one(sql, params=None):
            if 'FROM employees e' in sql:
                return {'id': 4, 'full_name': 'Regular Staff', 'employee_code': 'EMP-04', 'role': 'STAFF'}
            if 'FROM sales_persons' in sql:
                return None if len(exec_calls) == 0 else {'id': 99}
            return None

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(employee_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(employee_routes, 'query_one', side_effect=fake_emp_query_one), \
             patch.object(employee_routes, 'execute', side_effect=lambda sql, params=None: exec_calls.append((sql, params)) or {'lastrowid': 1, 'rowcount': 1}):
            # Assign
            r_assign = self.client.put('/api/employees/4/sales-role', json={'is_sales_person': True}, headers=self._auth_header(self.admin_token))
            self.assertEqual(r_assign.status_code, 200)
            self.assertTrue(r_assign.get_json()['data']['is_sales_person'])
            self.assertIn('INSERT IGNORE INTO sales_persons', exec_calls[0][0])

            # Remove
            r_remove = self.client.put('/api/employees/4/sales-role', json={'is_sales_person': False}, headers=self._auth_header(self.admin_token))
            self.assertEqual(r_remove.status_code, 200)
            self.assertFalse(r_remove.get_json()['data']['is_sales_person'])
            self.assertIn('DELETE FROM sales_persons', exec_calls[1][0])

    def test_05_sales_checkin_rejects_missing_or_invalid_gps(self):
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None):
            for bad in ({}, {'latitude': 13.08}, {'latitude': 'abc', 'longitude': 80.27}, {'latitude': 999, 'longitude': 80.27}, {'latitude': float('nan'), 'longitude': 80.27}):
                res = self.client.post('/api/sales/check-in', json=bad, headers=self._auth_header(self.sales_token))
                self.assertEqual(res.status_code, 400)
                self.assertFalse(res.get_json()['success'])

    def test_06_sales_checkin_allows_immediate_repeat_after_checkout(self):
        captured_execs = []

        def fake_execute(sql, params=None):
            captured_execs.append((sql, params))
            return {'lastrowid': 99, 'rowcount': 1}

        # When no visit is IN_PROGRESS, immediate repeat check-in at the exact same location succeeds
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=None), \
             patch.object(sales_routes, 'execute', side_effect=fake_execute):
            res = self.client.post('/api/sales/check-in', json={'latitude': 13.0827, 'longitude': 80.2707}, headers=self._auth_header(self.sales_token))
            self.assertEqual(res.status_code, 201)
            self.assertEqual(res.get_json()['data']['status'], 'IN_PROGRESS')

    def test_07_sales_checkin_saves_photo_and_record(self):
        raw_jpeg = make_test_jpeg_bytes()
        b64_photo = 'data:image/jpeg;base64,' + base64.b64encode(raw_jpeg).decode('ascii')
        captured_execs = []
        created_filename = None

        def fake_execute(sql, params=None):
            captured_execs.append((sql, params))
            if 'INSERT INTO sales_checkins' in sql:
                return {'lastrowid': 77, 'rowcount': 1}
            return {'lastrowid': 1, 'rowcount': 1}

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'ensure_selfie_table', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=None), \
             patch.object(sales_routes, 'execute', side_effect=fake_execute):
            res = self.client.post(
                '/api/sales/check-in',
                json={
                    'latitude': 13.0827,
                    'longitude': 80.2707,
                    'accuracy': 12.5,
                    'photo': b64_photo,
                    'location_note': 'Client HQ',
                    'remarks': 'Site visit'
                },
                headers=self._auth_header(self.sales_token)
            )
            self.assertEqual(res.status_code, 201)
            data = res.get_json()['data']
            self.assertEqual(data['id'], 77)
            self.assertEqual(data['employee_id'], 2)
            self.assertEqual(data['location_note'], 'Client HQ')
            self.assertTrue(data['photo_filename'].startswith('sales_emp2_'))
            created_filename = data['photo_filename']

        # Clean up disk cache written during test
        if created_filename:
            test_path = os.path.join(Config.UPLOAD_FOLDER, created_filename)
            if os.path.exists(test_path):
                os.remove(test_path)

        sqls = [s for s, _ in captured_execs]
        self.assertTrue(any('INSERT INTO selfie_storage' in s for s in sqls))
        self.assertTrue(any('INSERT INTO sales_checkins' in s for s in sqls))

    def test_08_sales_checkin_rejects_invalid_image(self):
        bad_b64 = 'data:image/jpeg;base64,' + base64.b64encode(b'not-a-real-image').decode('ascii')
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=None):
            res = self.client.post(
                '/api/sales/check-in',
                json={'latitude': 13.0827, 'longitude': 80.2707, 'photo': bad_b64},
                headers=self._auth_header(self.sales_token)
            )
            self.assertEqual(res.status_code, 400)
            self.assertIn('Invalid image', res.get_json()['message'])

    def test_09_cross_employee_access_denied(self):
        other_record = {
            'id': 55,
            'employee_id': 3,
            'employee_code': 'SLS-02',
            'full_name': 'Sales Two',
            'is_active_sales_person': 1,
            'photo_filename': 'sales_emp3_test.jpg'
        }
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=other_record):
            # Sales One cannot view Sales Two's detail
            res = self.client.get('/api/sales/checkins/55', headers=self._auth_header(self.sales_token))
            self.assertEqual(res.status_code, 403)

            # Admin CAN view Sales Two's detail
            res_admin = self.client.get('/api/sales/checkins/55', headers=self._auth_header(self.admin_token))
            self.assertEqual(res_admin.status_code, 200)
            self.assertEqual(res_admin.get_json()['data']['checkin']['employee_id'], 3)

        # Sales One cannot view Sales Two's photo
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=None):
            res_photo = self.client.get('/api/sales/photo/sales_emp3_test.jpg', headers=self._auth_header(self.sales_token))
            self.assertEqual(res_photo.status_code, 403)

    def test_10_admin_sales_dashboard_endpoints_work(self):
        fake_sales_emps = [
            {'id': 2, 'employee_code': 'SLS-01', 'full_name': 'Sales One', 'total_checkins': 3, 'today_checkins': 1}
        ]
        fake_checkins = [
            {'id': 1, 'employee_id': 2, 'full_name': 'Sales One', 'is_active_sales_person': 1, 'latitude': 13.08, 'longitude': 80.27, 'photo_filename': 'sales_emp2_a.jpg'}
        ]
        fake_summary = {'sales_employees_count': 1, 'total_checkins': 3, 'today_checkins': 1, 'photos_count': 2}

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_all', side_effect=[fake_sales_emps, fake_checkins]), \
             patch.object(sales_routes, 'query_one', return_value=fake_summary):
            r_emps = self.client.get('/api/sales/employees', headers=self._auth_header(self.admin_token))
            self.assertEqual(r_emps.status_code, 200)
            self.assertEqual(r_emps.get_json()['data']['total'], 1)
            self.assertTrue(r_emps.get_json()['data']['employees'][0]['is_sales_person'])

            r_list = self.client.get('/api/sales/checkins?employee_id=2&date=2026-12-27', headers=self._auth_header(self.admin_token))
            self.assertEqual(r_list.status_code, 200)
            self.assertEqual(r_list.get_json()['data']['filtered_count'], 1)
            self.assertEqual(r_list.get_json()['data']['summary']['photos_count'], 2)

    def test_11_sales_checkout_requires_photo_and_completes_visit(self):
        now_ist = datetime.now(ZoneInfo(Config.TIMEZONE))
        active_visit = {
            'id': 88,
            'employee_id': 2,
            'check_in_date': now_ist.date(),
            'check_in_time': (now_ist - timedelta(minutes=42)).replace(tzinfo=None),
            'status': 'IN_PROGRESS',
            'check_out_time': None,
            'location_note': 'Port Gate 4',
            'photo_filename': 'sales_emp2_in.jpg'
        }
        other_emp_visit = {**active_visit, 'employee_id': 3}
        raw_jpeg = make_test_jpeg_bytes(color=(5, 150, 105))
        b64_photo = 'data:image/jpeg;base64,' + base64.b64encode(raw_jpeg).decode('ascii')
        exec_calls = []

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'ensure_selfie_table', return_value=None):
            # Missing checkout photo rejected
            r_nophoto = self.client.post(
                '/api/sales/check-out',
                json={'checkin_id': 88, 'latitude': 13.083, 'longitude': 80.271},
                headers=self._auth_header(self.sales_token)
            )
            self.assertEqual(r_nophoto.status_code, 400)
            self.assertIn('photograph is required', r_nophoto.get_json()['message'])

            # Cannot check out another salesperson's visit
            with patch.object(sales_routes, 'query_one', return_value=other_emp_visit):
                r_cross = self.client.post(
                    '/api/sales/check-out',
                    json={'checkin_id': 88, 'latitude': 13.083, 'longitude': 80.271, 'photo': b64_photo},
                    headers=self._auth_header(self.sales_token)
                )
                self.assertEqual(r_cross.status_code, 403)

            # Valid checkout saves photo, marks COMPLETED, and computes duration
            with patch.object(sales_routes, 'query_one', return_value=active_visit), \
                 patch.object(sales_routes, 'execute', side_effect=lambda sql, params=None: exec_calls.append((sql, params)) or {'lastrowid': 88, 'rowcount': 1}):
                r_ok = self.client.post(
                    '/api/sales/check-out',
                    json={'checkin_id': 88, 'latitude': 13.083, 'longitude': 80.271, 'accuracy': 10, 'remarks': 'Deal closed', 'photo': b64_photo},
                    headers=self._auth_header(self.sales_token)
                )
                self.assertEqual(r_ok.status_code, 200)
                data = r_ok.get_json()['data']
                self.assertEqual(data['status'], 'COMPLETED')
                self.assertGreaterEqual(data['duration_minutes'], 41)
                self.assertTrue(data['check_out_photo_filename'].startswith('sales_out_emp2_'))
                out_file = os.path.join(Config.UPLOAD_FOLDER, data['check_out_photo_filename'])
                if os.path.exists(out_file):
                    os.remove(out_file)

        self.assertTrue(any('UPDATE sales_checkins' in s and "status = 'COMPLETED'" in s for s, _ in exec_calls))

    def test_12_checkin_blocked_while_visit_in_progress(self):
        now_ist = datetime.now(ZoneInfo(Config.TIMEZONE))
        open_visit = {
            'id': 90,
            'check_in_time': (now_ist - timedelta(minutes=15)).replace(tzinfo=None),
            'check_out_time': None,
            'status': 'IN_PROGRESS',
            'latitude': 13.08,
            'longitude': 80.27
        }
        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'query_one', return_value=open_visit):
            res = self.client.post('/api/sales/check-in', json={'latitude': 13.09, 'longitude': 80.28}, headers=self._auth_header(self.sales_token))
            self.assertEqual(res.status_code, 409)
            self.assertIn('check out', res.get_json()['message'].lower())

    def test_13_delete_visit_is_admin_only_and_cleans_photos(self):
        target = {
            'id': 101,
            'employee_id': 2,
            'full_name': 'Sales One',
            'employee_code': 'SLS-01',
            'location_note': 'Test Client',
            'photo_filename': 'sales_emp2_in.jpg',
            'check_out_photo_filename': 'sales_out_emp2_out.jpg'
        }
        exec_calls = []

        with patch.object(auth_mod, 'ensure_sales_schema', return_value=None), \
             patch.object(auth_mod, 'query_one', side_effect=self._mock_auth_lookup), \
             patch.object(sales_routes, 'ensure_sales_schema', return_value=None), \
             patch.object(sales_routes, 'ensure_selfie_table', return_value=None):
            # Sales & regular staff cannot delete visits
            r_sales = self.client.delete('/api/sales/checkins/101', headers=self._auth_header(self.sales_token))
            self.assertEqual(r_sales.status_code, 403)
            r_reg = self.client.delete('/api/sales/checkins/101', headers=self._auth_header(self.regular_token))
            self.assertEqual(r_reg.status_code, 403)

            # Admin gets 404 when visit does not exist
            with patch.object(sales_routes, 'query_one', return_value=None):
                r_missing = self.client.delete('/api/sales/checkins/999', headers=self._auth_header(self.admin_token))
                self.assertEqual(r_missing.status_code, 404)

            # Admin deletes visit and cleans up both linked photos
            with patch.object(sales_routes, 'query_one', return_value=target), \
                 patch.object(sales_routes, 'execute', side_effect=lambda sql, params=None: exec_calls.append((sql, params)) or {'lastrowid': 0, 'rowcount': 1}):
                r_ok = self.client.delete('/api/sales/checkins/101', headers=self._auth_header(self.admin_token))
                self.assertEqual(r_ok.status_code, 200)
                self.assertEqual(r_ok.get_json()['data']['deleted_id'], 101)

        self.assertTrue(any('DELETE FROM sales_checkins' in s for s, _ in exec_calls))
        deleted_photos = [p[0] for s, p in exec_calls if 'DELETE FROM selfie_storage' in s]
        self.assertEqual(set(deleted_photos), {'sales_emp2_in.jpg', 'sales_out_emp2_out.jpg'})


if __name__ == '__main__':
    unittest.main(verbosity=2)


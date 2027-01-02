import os
import io
import math
import base64
import uuid
from datetime import datetime
from zoneinfo import ZoneInfo
from flask import Blueprint, request, g, send_from_directory, current_app, Response
from werkzeug.utils import secure_filename
from PIL import Image, ImageOps
from app.config import Config
from app.db import query_one, query_all, execute, ensure_selfie_table, ensure_sales_schema, ensure_resignation_schema
from app.utils.response import success_response, error_response
from app.middleware.auth import jwt_required, role_required
from app.middleware.audit import log_audit

sales_bp = Blueprint('sales', __name__, url_prefix='/api/sales')

MAX_PHOTO_BYTES = 10 * 1024 * 1024  # 10 MB upload cap before optimization
MAX_IMAGE_DIMENSION = 1280


def get_kolkata_now():
    """Returns current datetime in Asia/Kolkata timezone."""
    return datetime.now(ZoneInfo(Config.TIMEZONE))


def format_minutes_to_hm(minutes):
    """Formats minutes integer into 'Xh YYm' or '0m'."""
    try:
        total_m = int(minutes or 0)
    except (ValueError, TypeError):
        return "0m"
    if total_m <= 0:
        return "0m"
    h = total_m // 60
    m = total_m % 60
    if h == 0:
        return f"{m}m"
    return f"{h}h {m:02d}m"


def haversine_meters(lat1, lon1, lat2, lon2):
    """Great-circle distance between two GPS points in meters."""
    r = 6371000.0
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    d_phi = math.radians(float(lat2) - float(lat1))
    d_lambda = math.radians(float(lon2) - float(lon1))
    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    return r * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def _sales_person_required():
    """Helper validating that current authenticated user is a designated Sales Person."""
    if not g.user.get('employee_id'):
        return error_response("No employee profile associated with this account.", 403)
    if not g.user.get('is_sales_person'):
        return error_response("Access forbidden: This feature is restricted to designated Sales Persons.", 403)
    return None


def _normalize_and_save_photo(raw_bytes, prefix="sales"):
    """
    Validates image bytes using Pillow, auto-orients EXIF, resizes oversized images,
    and saves as JPEG to both Config.UPLOAD_FOLDER and MySQL selfie_storage table.
    """
    if not raw_bytes:
        return None
    if len(raw_bytes) > MAX_PHOTO_BYTES:
        raise ValueError("Photograph exceeds the 10 MB size limit.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode not in ('RGB', 'L'):
                img = img.convert('RGB')
            elif img.mode == 'L':
                img = img.convert('RGB')
            img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format='JPEG', quality=82, optimize=True)
            image_bytes = buf.getvalue()
    except Exception:
        raise ValueError("Invalid image file. Please upload a valid JPEG, PNG, or WebP photograph.")

    filename = f"{prefix}_{uuid.uuid4().hex[:12]}.jpg"
    filepath = os.path.join(Config.UPLOAD_FOLDER, filename)

    # 1. Local disk cache (fast serving)
    try:
        with open(filepath, 'wb') as f:
            f.write(image_bytes)
    except Exception as e:
        if current_app:
            current_app.logger.warning(f"Could not cache sales photo to disk: {e}")

    # 2. Persistent MySQL storage (reuses existing selfie_storage table)
    ensure_selfie_table()
    execute(
        """
        INSERT INTO selfie_storage (filename, image_data)
        VALUES (%s, %s)
        ON DUPLICATE KEY UPDATE image_data = VALUES(image_data)
        """,
        (filename, image_bytes)
    )

    return filename


def _decode_base64_photo(photo_str):
    if not photo_str:
        return None
    if ',' in photo_str:
        photo_str = photo_str.split(',', 1)[1]
    try:
        return base64.b64decode(photo_str, validate=True)
    except Exception:
        try:
            return base64.b64decode(photo_str.strip())
        except Exception:
            raise ValueError("Failed to decode uploaded photo data.")


def _parse_valid_coordinates(lat_raw, lng_raw, acc_raw=None):
    if lat_raw is None or lng_raw is None or str(lat_raw).strip() == '' or str(lng_raw).strip() == '':
        return None, "Real GPS coordinates (latitude and longitude) are required. Please enable location permissions and try again."

    try:
        lat = float(lat_raw)
        lng = float(lng_raw)
    except (ValueError, TypeError):
        return None, "GPS coordinates must be valid numeric values."

    if math.isnan(lat) or math.isnan(lng) or math.isinf(lat) or math.isinf(lng):
        return None, "GPS coordinates are invalid."

    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return None, "GPS coordinates are out of valid range."

    acc = None
    if acc_raw is not None and str(acc_raw).strip() != '':
        try:
            parsed_acc = float(acc_raw)
            if not (math.isnan(parsed_acc) or math.isinf(parsed_acc)) and parsed_acc >= 0:
                acc = round(parsed_acc, 2)
        except (ValueError, TypeError):
            acc = None

    return (lat, lng, acc), None


def _format_checkin_row(row):
    """Ensure consistent serializable fields on sales check-in rows."""
    if not row:
        return row
    if 'is_active_sales_person' in row:
        row['is_active_sales_person'] = bool(row.get('is_active_sales_person'))
    else:
        row['is_active_sales_person'] = True
    row['status'] = row.get('status') or ('COMPLETED' if row.get('check_out_time') else 'IN_PROGRESS')
    row['duration_minutes'] = int(row.get('duration_minutes') or 0)
    row['duration_formatted'] = format_minutes_to_hm(row['duration_minutes']) if row.get('check_out_time') else None
    return row


@sales_bp.route('/check-in', methods=['POST'])
@jwt_required
def create_sales_checkin():
    """
    Sales employee check-in endpoint.
    Requires designated Sales Person role and valid live GPS coordinates.
    Prevents starting a duplicate visit while an IN_PROGRESS visit is still open,
    plus rapid double-taps and identical-location duplicates.
    """
    ensure_sales_schema()
    access_err = _sales_person_required()
    if access_err:
        return access_err

    employee_id = g.user['employee_id']

    # Support both multipart/form-data and application/json
    if request.content_type and request.content_type.startswith('multipart/form-data'):
        lat_raw = request.form.get('latitude')
        lng_raw = request.form.get('longitude')
        acc_raw = request.form.get('accuracy')
        location_note = (request.form.get('location_note') or '').strip()[:255] or None
        remarks = (request.form.get('remarks') or '').strip() or None
        photo_file = request.files.get('photo')
        photo_bytes = photo_file.read() if (photo_file and photo_file.filename) else None
    else:
        data = request.get_json(silent=True) or {}
        lat_raw = data.get('latitude')
        lng_raw = data.get('longitude')
        acc_raw = data.get('accuracy')
        location_note = (data.get('location_note') or '').strip()[:255] or None
        remarks = (data.get('remarks') or '').strip() or None
        photo_str = data.get('photo')
        try:
            photo_bytes = _decode_base64_photo(photo_str) if photo_str else None
        except ValueError as e:
            return error_response(str(e), 400)

    coords, coord_err = _parse_valid_coordinates(lat_raw, lng_raw, acc_raw)
    if coord_err:
        return error_response(coord_err, 400)
    lat, lng, acc = coords

    now_ist = get_kolkata_now()
    today_str = now_ist.strftime('%Y-%m-%d')
    server_time_str = now_ist.strftime('%Y-%m-%d %H:%M:%S')

    # Ensure employee checks out of any currently open visit before starting the next one
    open_visit = query_one(
        """
        SELECT id, check_in_time
        FROM sales_checkins
        WHERE employee_id = %s AND status = 'IN_PROGRESS' AND check_out_time IS NULL
        ORDER BY check_in_time DESC, id DESC
        LIMIT 1
        """,
        (employee_id,)
    )
    if open_visit and open_visit.get('check_in_time'):
        recent_dt = open_visit['check_in_time']
        if isinstance(recent_dt, str):
            recent_dt = datetime.fromisoformat(recent_dt)
        if recent_dt.tzinfo is None:
            recent_dt = recent_dt.replace(tzinfo=ZoneInfo(Config.TIMEZONE))
        return error_response(
            f"You already have an active visit checked in at {recent_dt.strftime('%I:%M %p')}. Please check out with a photo to complete it before starting a new visit.",
            409
        )

    # Process & save uploaded photo if provided
    photo_filename = None
    if photo_bytes is not None:
        try:
            photo_filename = _normalize_and_save_photo(photo_bytes, prefix=f"sales_emp{employee_id}_{today_str}")
        except ValueError as e:
            return error_response(str(e), 400)
        except Exception as e:
            if current_app:
                current_app.logger.error(f"Sales photo save failed: {e}")
            return error_response("Failed to save uploaded photograph. Please try again.", 500)

    res = execute(
        """
        INSERT INTO sales_checkins
          (employee_id, check_in_date, check_in_time, latitude, longitude, accuracy, photo_filename, location_note, remarks, status)
        VALUES
          (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'IN_PROGRESS')
        """,
        (employee_id, today_str, server_time_str, lat, lng, acc, photo_filename, location_note, remarks)
    )
    checkin_id = res['lastrowid']

    log_audit(
        user_id=g.user['id'],
        action='SALES_CHECK_IN',
        entity_type='SALES_CHECKIN',
        entity_id=checkin_id,
        description=f"Sales check-in at {server_time_str} IST (Lat: {lat}, Lng: {lng}, Photo: {bool(photo_filename)})"
    )

    return success_response(
        data={
            'id': checkin_id,
            'employee_id': employee_id,
            'check_in_date': today_str,
            'check_in_time': server_time_str,
            'check_in_formatted': now_ist.strftime('%I:%M %p'),
            'check_in_exact': now_ist.strftime('%I:%M:%S %p'),
            'date_formatted': now_ist.strftime('%b %d, %Y'),
            'latitude': lat,
            'longitude': lng,
            'accuracy': acc,
            'photo_filename': photo_filename,
            'location_note': location_note,
            'remarks': remarks,
            'status': 'IN_PROGRESS'
        },
        message="Sales check-in recorded successfully.",
        status_code=201
    )


@sales_bp.route('/check-out', methods=['POST'])
@jwt_required
def complete_sales_checkout():
    """
    Sales employee check-out endpoint to complete an active IN_PROGRESS visit.
    Requires live GPS coordinates and a live check-out photograph.
    """
    ensure_sales_schema()
    access_err = _sales_person_required()
    if access_err:
        return access_err

    employee_id = g.user['employee_id']

    if request.content_type and request.content_type.startswith('multipart/form-data'):
        checkin_id_raw = request.form.get('checkin_id')
        lat_raw = request.form.get('latitude')
        lng_raw = request.form.get('longitude')
        acc_raw = request.form.get('accuracy')
        checkout_remarks = (request.form.get('remarks') or request.form.get('check_out_remarks') or '').strip() or None
        photo_file = request.files.get('photo')
        photo_bytes = photo_file.read() if (photo_file and photo_file.filename) else None
    else:
        data = request.get_json(silent=True) or {}
        checkin_id_raw = data.get('checkin_id')
        lat_raw = data.get('latitude')
        lng_raw = data.get('longitude')
        acc_raw = data.get('accuracy')
        checkout_remarks = (data.get('remarks') or data.get('check_out_remarks') or '').strip() or None
        photo_str = data.get('photo')
        try:
            photo_bytes = _decode_base64_photo(photo_str) if photo_str else None
        except ValueError as e:
            return error_response(str(e), 400)

    coords, coord_err = _parse_valid_coordinates(lat_raw, lng_raw, acc_raw)
    if coord_err:
        return error_response(coord_err, 400)
    lat, lng, acc = coords

    if not photo_bytes:
        return error_response("A live check-out photograph is required to complete the sales visit.", 400)

    # Locate the active visit belonging to this salesperson
    if checkin_id_raw is not None and str(checkin_id_raw).strip() != '':
        try:
            target_id = int(checkin_id_raw)
        except (ValueError, TypeError):
            return error_response("Invalid checkin_id value.", 400)
        visit = query_one(
            """
            SELECT id, employee_id, check_in_date, check_in_time, status, check_out_time, location_note, photo_filename
            FROM sales_checkins
            WHERE id = %s
            """,
            (target_id,)
        )
        if not visit:
            return error_response("Sales visit not found.", 404)
        if visit['employee_id'] != employee_id:
            return error_response("Access forbidden: You can only check out of your own sales visit.", 403)
        if visit.get('check_out_time') or visit.get('status') == 'COMPLETED':
            return error_response("This sales visit has already been checked out and completed.", 409)
    else:
        visit = query_one(
            """
            SELECT id, employee_id, check_in_date, check_in_time, status, check_out_time, location_note, photo_filename
            FROM sales_checkins
            WHERE employee_id = %s AND status = 'IN_PROGRESS' AND check_out_time IS NULL
            ORDER BY check_in_time DESC, id DESC
            LIMIT 1
            """,
            (employee_id,)
        )
        if not visit:
            return error_response("No active sales visit found to check out. Please check in first.", 400)

    now_ist = get_kolkata_now()
    today_str = now_ist.strftime('%Y-%m-%d')
    server_time_str = now_ist.strftime('%Y-%m-%d %H:%M:%S')

    check_in_dt = visit['check_in_time']
    if isinstance(check_in_dt, str):
        check_in_dt = datetime.fromisoformat(check_in_dt)
    if check_in_dt.tzinfo is None:
        check_in_dt = check_in_dt.replace(tzinfo=ZoneInfo(Config.TIMEZONE))
    duration_minutes = max(0, int((now_ist - check_in_dt).total_seconds() // 60))

    try:
        checkout_photo_filename = _normalize_and_save_photo(
            photo_bytes,
            prefix=f"sales_out_emp{employee_id}_{today_str}"
        )
    except ValueError as e:
        return error_response(str(e), 400)
    except Exception as e:
        if current_app:
            current_app.logger.error(f"Sales check-out photo save failed: {e}")
        return error_response("Failed to save check-out photograph. Please try again.", 500)

    execute(
        """
        UPDATE sales_checkins
        SET check_out_time = %s,
            check_out_latitude = %s,
            check_out_longitude = %s,
            check_out_accuracy = %s,
            check_out_photo_filename = %s,
            check_out_remarks = %s,
            duration_minutes = %s,
            status = 'COMPLETED'
        WHERE id = %s
        """,
        (server_time_str, lat, lng, acc, checkout_photo_filename, checkout_remarks, duration_minutes, visit['id'])
    )

    log_audit(
        user_id=g.user['id'],
        action='SALES_CHECK_OUT',
        entity_type='SALES_CHECKIN',
        entity_id=visit['id'],
        description=f"Sales check-out at {server_time_str} IST (Duration: {duration_minutes}m, Lat: {lat}, Lng: {lng})"
    )

    return success_response(
        data={
            'id': visit['id'],
            'employee_id': employee_id,
            'location_note': visit.get('location_note'),
            'check_in_formatted': check_in_dt.strftime('%I:%M %p'),
            'check_in_date_formatted': check_in_dt.strftime('%b %d, %Y'),
            'check_out_time': server_time_str,
            'check_out_formatted': now_ist.strftime('%I:%M %p'),
            'check_out_exact': now_ist.strftime('%I:%M:%S %p'),
            'check_out_date_formatted': now_ist.strftime('%b %d, %Y'),
            'check_out_latitude': lat,
            'check_out_longitude': lng,
            'check_out_accuracy': acc,
            'check_out_photo_filename': checkout_photo_filename,
            'check_out_remarks': checkout_remarks,
            'duration_minutes': duration_minutes,
            'duration_formatted': format_minutes_to_hm(duration_minutes),
            'status': 'COMPLETED'
        },
        message="Sales visit checked out and completed successfully."
    )


@sales_bp.route('/my-checkins', methods=['GET'])
@jwt_required
def get_my_sales_checkins():
    """Sales employee retrieves only their own check-in/check-out history and active visit."""
    ensure_sales_schema()
    access_err = _sales_person_required()
    if access_err:
        return access_err

    employee_id = g.user['employee_id']
    date_filter = (request.args.get('date') or '').strip()
    start_date = (request.args.get('start_date') or '').strip()
    end_date = (request.args.get('end_date') or '').strip()

    sql = """
        SELECT
            sc.id,
            sc.employee_id,
            sc.check_in_date,
            DATE_FORMAT(sc.check_in_date, '%%b %%d, %%Y') AS date_formatted,
            sc.check_in_time,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i %%p') AS check_in_formatted,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i:%%s %%p') AS check_in_exact,
            sc.latitude,
            sc.longitude,
            sc.accuracy,
            sc.photo_filename,
            sc.location_note,
            sc.remarks,
            sc.check_out_time,
            DATE_FORMAT(sc.check_out_time, '%%b %%d, %%Y') AS check_out_date_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i %%p') AS check_out_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i:%%s %%p') AS check_out_exact,
            sc.check_out_latitude,
            sc.check_out_longitude,
            sc.check_out_accuracy,
            sc.check_out_photo_filename,
            sc.check_out_remarks,
            sc.duration_minutes,
            sc.status,
            sc.created_at
        FROM sales_checkins sc
        WHERE sc.employee_id = %s
    """
    params = [employee_id]

    if date_filter:
        sql += " AND sc.check_in_date = %s"
        params.append(date_filter)
    else:
        if start_date:
            sql += " AND sc.check_in_date >= %s"
            params.append(start_date)
        if end_date:
            sql += " AND sc.check_in_date <= %s"
            params.append(end_date)

    sql += " ORDER BY sc.check_in_time DESC, sc.id DESC"
    checkins = [_format_checkin_row(r) for r in (query_all(sql, params) or [])]

    active_row = query_one(
        """
        SELECT
            sc.id,
            sc.employee_id,
            sc.check_in_date,
            DATE_FORMAT(sc.check_in_date, '%%b %%d, %%Y') AS date_formatted,
            sc.check_in_time,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i %%p') AS check_in_formatted,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i:%%s %%p') AS check_in_exact,
            sc.latitude,
            sc.longitude,
            sc.accuracy,
            sc.photo_filename,
            sc.location_note,
            sc.remarks,
            sc.status
        FROM sales_checkins sc
        WHERE sc.employee_id = %s AND sc.status = 'IN_PROGRESS' AND sc.check_out_time IS NULL
        ORDER BY sc.check_in_time DESC, sc.id DESC
        LIMIT 1
        """,
        (employee_id,)
    )
    if active_row and active_row.get('check_in_time'):
        in_dt = active_row['check_in_time']
        if isinstance(in_dt, str):
            in_dt = datetime.fromisoformat(in_dt)
        if in_dt.tzinfo is None:
            in_dt = in_dt.replace(tzinfo=ZoneInfo(Config.TIMEZONE))
        active_row['elapsed_minutes'] = max(0, int((get_kolkata_now() - in_dt).total_seconds() // 60))
        active_row['elapsed_formatted'] = format_minutes_to_hm(active_row['elapsed_minutes'])

    today_str = get_kolkata_now().strftime('%Y-%m-%d')
    today_row = query_one(
        "SELECT COUNT(*) AS cnt FROM sales_checkins WHERE employee_id = %s AND check_in_date = %s",
        (employee_id, today_str)
    )
    total_row = query_one(
        "SELECT COUNT(*) AS cnt FROM sales_checkins WHERE employee_id = %s",
        (employee_id,)
    )

    return success_response(
        data={
            'checkins': checkins,
            'active_checkin': active_row,
            'today_date': today_str,
            'today_count': int((today_row or {}).get('cnt') or 0),
            'total_count': int((total_row or {}).get('cnt') or 0),
            'filtered_count': len(checkins)
        },
        message="Sales check-in history retrieved."
    )


@sales_bp.route('/employees', methods=['GET'])
@role_required(['ADMIN'])
def list_sales_employees():
    """
    Admin retrieves active Sales Persons and past/resigned employees who have
    sales role assignments or historical sales check-in records.
    """
    ensure_sales_schema()
    ensure_resignation_schema()
    today_str = get_kolkata_now().strftime('%Y-%m-%d')

    sql = """
        SELECT
            e.id,
            e.employee_code,
            e.full_name,
            e.phone,
            e.email,
            e.department,
            e.designation,
            e.status,
            sp.assigned_at,
            CASE WHEN sp.id IS NOT NULL THEN 1 ELSE 0 END AS is_sales_person,
            CASE WHEN e.status = 'INACTIVE' OR re.id IS NOT NULL THEN 1 ELSE 0 END AS is_resigned,
            DATE_FORMAT(re.resigned_date, '%%Y-%%m-%%d') AS resigned_date,
            re.reason AS resignation_reason,
            COUNT(sc.id) AS total_checkins,
            COALESCE(SUM(CASE WHEN sc.check_in_date = %s THEN 1 ELSE 0 END), 0) AS today_checkins,
            COALESCE(SUM(CASE WHEN sc.status = 'IN_PROGRESS' AND sc.check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS active_visits,
            MAX(sc.check_in_time) AS last_check_in_time,
            DATE_FORMAT(MAX(sc.check_in_time), '%%b %%d, %%Y %%h:%%i %%p') AS last_check_in_formatted
        FROM employees e
        LEFT JOIN sales_persons sp ON e.id = sp.employee_id
        LEFT JOIN resigned_employees re ON e.id = re.employee_id
        LEFT JOIN sales_checkins sc ON e.id = sc.employee_id
        WHERE sp.id IS NOT NULL OR sc.id IS NOT NULL
        GROUP BY e.id, e.employee_code, e.full_name, e.phone, e.email, e.department, e.designation, e.status, sp.id, sp.assigned_at, re.id, re.resigned_date, re.reason
        ORDER BY e.full_name ASC
    """
    rows = query_all(sql, (today_str,)) or []
    active_employees = []
    past_employees = []

    for emp in rows:
        emp['total_checkins'] = int(emp.get('total_checkins') or 0)
        emp['today_checkins'] = int(emp.get('today_checkins') or 0)
        emp['active_visits'] = int(emp.get('active_visits') or 0)
        emp['is_sales_person'] = bool(emp['is_sales_person']) if 'is_sales_person' in emp else True
        emp['is_resigned'] = bool(emp.get('is_resigned'))
        if emp['is_resigned']:
            past_employees.append(emp)
        elif emp['is_sales_person']:
            active_employees.append(emp)

    return success_response(
        data={
            'employees': active_employees,
            'past_employees': past_employees,
            'total': len(active_employees),
            'past_total': len(past_employees),
            'today_date': today_str
        },
        message="Sales employees retrieved."
    )


@sales_bp.route('/checkins', methods=['GET'])
@role_required(['ADMIN'])
def list_all_sales_checkins():
    """
    Admin retrieves sales check-ins with optional filters:
    employee_id, date (exact YYYY-MM-DD), start_date, end_date, search.
    """
    ensure_sales_schema()
    ensure_resignation_schema()

    employee_id = request.args.get('employee_id', '').strip()
    date_filter = request.args.get('date', '').strip()
    start_date = request.args.get('start_date', '').strip()
    end_date = request.args.get('end_date', '').strip()
    search = request.args.get('search', '').strip()

    sql = """
        SELECT
            sc.id,
            sc.employee_id,
            e.employee_code,
            e.full_name,
            e.phone,
            e.email,
            e.department,
            e.designation,
            e.status AS employee_status,
            CASE WHEN e.status = 'INACTIVE' OR re.id IS NOT NULL THEN 1 ELSE 0 END AS is_resigned,
            DATE_FORMAT(re.resigned_date, '%%Y-%%m-%%d') AS resigned_date,
            CASE WHEN sp.id IS NOT NULL THEN 1 ELSE 0 END AS is_active_sales_person,
            sc.check_in_date,
            DATE_FORMAT(sc.check_in_date, '%%b %%d, %%Y') AS date_formatted,
            sc.check_in_time,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i %%p') AS check_in_formatted,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i:%%s %%p') AS check_in_exact,
            sc.latitude,
            sc.longitude,
            sc.accuracy,
            sc.photo_filename,
            sc.location_note,
            sc.remarks,
            sc.check_out_time,
            DATE_FORMAT(sc.check_out_time, '%%b %%d, %%Y') AS check_out_date_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i %%p') AS check_out_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i:%%s %%p') AS check_out_exact,
            sc.check_out_latitude,
            sc.check_out_longitude,
            sc.check_out_accuracy,
            sc.check_out_photo_filename,
            sc.check_out_remarks,
            sc.duration_minutes,
            sc.status,
            sc.created_at
        FROM sales_checkins sc
        INNER JOIN employees e ON sc.employee_id = e.id
        LEFT JOIN sales_persons sp ON e.id = sp.employee_id
        LEFT JOIN resigned_employees re ON e.id = re.employee_id
        WHERE 1=1
    """
    params = []

    if employee_id:
        try:
            sql += " AND sc.employee_id = %s"
            params.append(int(employee_id))
        except ValueError:
            return error_response("Invalid employee_id parameter.", 400)

    if date_filter:
        sql += " AND sc.check_in_date = %s"
        params.append(date_filter)
    else:
        if start_date:
            sql += " AND sc.check_in_date >= %s"
            params.append(start_date)
        if end_date:
            sql += " AND sc.check_in_date <= %s"
            params.append(end_date)

    if search:
        sql += " AND (e.full_name LIKE %s OR e.employee_code LIKE %s OR sc.location_note LIKE %s OR sc.remarks LIKE %s OR sc.check_out_remarks LIKE %s)"
        like = f"%{search}%"
        params.extend([like, like, like, like, like])

    sql += " ORDER BY sc.check_in_time DESC, sc.id DESC"
    checkins = [_format_checkin_row(r) for r in (query_all(sql, params) or [])]
    for r in checkins:
        r['is_resigned'] = bool(r.get('is_resigned'))

    today_str = get_kolkata_now().strftime('%Y-%m-%d')
    summary_row = query_one(
        """
        SELECT
            (SELECT COUNT(*) FROM sales_persons sp INNER JOIN employees emp ON sp.employee_id = emp.id WHERE emp.status = 'ACTIVE') AS sales_employees_count,
            COUNT(*) AS total_checkins,
            COALESCE(SUM(CASE WHEN check_in_date = %s THEN 1 ELSE 0 END), 0) AS today_checkins,
            COALESCE(SUM(CASE WHEN status = 'IN_PROGRESS' AND check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS active_visits,
            COALESCE(SUM(
                (CASE WHEN photo_filename IS NOT NULL AND photo_filename != '' THEN 1 ELSE 0 END) +
                (CASE WHEN check_out_photo_filename IS NOT NULL AND check_out_photo_filename != '' THEN 1 ELSE 0 END)
            ), 0) AS photos_count
        FROM sales_checkins
        """,
        (today_str,)
    ) or {}

    return success_response(
        data={
            'checkins': checkins,
            'filtered_count': len(checkins),
            'summary': {
                'sales_employees_count': int(summary_row.get('sales_employees_count') or 0),
                'total_checkins': int(summary_row.get('total_checkins') or 0),
                'today_checkins': int(summary_row.get('today_checkins') or 0),
                'active_visits': int(summary_row.get('active_visits') or 0),
                'photos_count': int(summary_row.get('photos_count') or 0),
                'today_date': today_str
            }
        },
        message="Sales check-ins retrieved."
    )


@sales_bp.route('/checkins/<int:checkin_id>', methods=['GET'])
@jwt_required
def get_sales_checkin_detail(checkin_id):
    """Retrieve a single sales check-in record (Admin or owning Sales employee)."""
    ensure_sales_schema()
    ensure_resignation_schema()

    record = query_one(
        """
        SELECT
            sc.id,
            sc.employee_id,
            e.employee_code,
            e.full_name,
            e.phone,
            e.email,
            e.department,
            e.designation,
            e.status AS employee_status,
            CASE WHEN e.status = 'INACTIVE' OR re.id IS NOT NULL THEN 1 ELSE 0 END AS is_resigned,
            DATE_FORMAT(re.resigned_date, '%%Y-%%m-%%d') AS resigned_date,
            CASE WHEN sp.id IS NOT NULL THEN 1 ELSE 0 END AS is_active_sales_person,
            sc.check_in_date,
            DATE_FORMAT(sc.check_in_date, '%%b %%d, %%Y') AS date_formatted,
            sc.check_in_time,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i %%p') AS check_in_formatted,
            TIME_FORMAT(sc.check_in_time, '%%h:%%i:%%s %%p') AS check_in_exact,
            sc.latitude,
            sc.longitude,
            sc.accuracy,
            sc.photo_filename,
            sc.location_note,
            sc.remarks,
            sc.check_out_time,
            DATE_FORMAT(sc.check_out_time, '%%b %%d, %%Y') AS check_out_date_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i %%p') AS check_out_formatted,
            TIME_FORMAT(sc.check_out_time, '%%h:%%i:%%s %%p') AS check_out_exact,
            sc.check_out_latitude,
            sc.check_out_longitude,
            sc.check_out_accuracy,
            sc.check_out_photo_filename,
            sc.check_out_remarks,
            sc.duration_minutes,
            sc.status,
            sc.created_at
        FROM sales_checkins sc
        INNER JOIN employees e ON sc.employee_id = e.id
        LEFT JOIN sales_persons sp ON e.id = sp.employee_id
        LEFT JOIN resigned_employees re ON e.id = re.employee_id
        WHERE sc.id = %s
        """,
        (checkin_id,)
    )
    if not record:
        return error_response("Sales check-in record not found.", 404)
    record['is_resigned'] = bool(record.get('is_resigned'))

    if g.user.get('role') != 'ADMIN':
        if not g.user.get('is_sales_person') or record['employee_id'] != g.user.get('employee_id'):
            return error_response("Access forbidden: You do not have permission to view this sales check-in.", 403)

    return success_response(data={'checkin': _format_checkin_row(record)}, message="Sales check-in detail retrieved.")


@sales_bp.route('/checkins/<int:checkin_id>', methods=['DELETE'])
@role_required(['ADMIN'])
def delete_sales_checkin(checkin_id):
    """
    Admin-only endpoint to permanently delete a single sales visit record
    and its associated check-in / check-out photographs.
    Does not affect employees, regular attendance, or other visits.
    """
    ensure_sales_schema()

    record = query_one(
        """
        SELECT sc.id, sc.employee_id, sc.location_note, sc.photo_filename, sc.check_out_photo_filename,
               e.full_name, e.employee_code
        FROM sales_checkins sc
        LEFT JOIN employees e ON sc.employee_id = e.id
        WHERE sc.id = %s
        """,
        (checkin_id,)
    )
    if not record:
        return error_response("Sales visit record not found.", 404)

    execute("DELETE FROM sales_checkins WHERE id = %s", (checkin_id,))

    # Clean up linked photos from disk cache and persistent storage (best-effort)
    for raw_name in (record.get('photo_filename'), record.get('check_out_photo_filename')):
        if not raw_name:
            continue
        safe_name = secure_filename(raw_name)
        if not safe_name:
            continue
        try:
            filepath = os.path.join(Config.UPLOAD_FOLDER, safe_name)
            if os.path.exists(filepath):
                os.remove(filepath)
        except Exception:
            pass
        try:
            ensure_selfie_table()
            execute("DELETE FROM selfie_storage WHERE filename = %s", (safe_name,))
        except Exception:
            pass

    log_audit(
        user_id=g.user['id'],
        action='SALES_VISIT_DELETED',
        entity_type='SALES_CHECKIN',
        entity_id=checkin_id,
        description=f"Admin deleted sales visit #{checkin_id} for {record.get('full_name') or record['employee_id']}"
    )

    return success_response(
        data={'deleted_id': checkin_id},
        message="Sales visit deleted successfully."
    )


@sales_bp.route('/photo/<filename>', methods=['GET'])
@jwt_required
def get_sales_photo(filename):
    """
    Secure authenticated endpoint to retrieve sales check-in & check-out photographs.
    Admins can view any sales photo; Sales employees can ONLY view their own.
    """
    ensure_sales_schema()
    safe_name = secure_filename(filename)
    if not safe_name:
        return error_response("Invalid filename.", 400)

    if g.user.get('role') != 'ADMIN':
        if not g.user.get('is_sales_person') or not g.user.get('employee_id'):
            return error_response("Access forbidden: You do not have permission to view this photo.", 403)
        owner_check = query_one(
            """
            SELECT id FROM sales_checkins
            WHERE employee_id = %s AND (photo_filename = %s OR check_out_photo_filename = %s)
            LIMIT 1
            """,
            (g.user['employee_id'], safe_name, safe_name)
        )
        if not owner_check:
            return error_response("Access forbidden: You do not have permission to view this photo.", 403)
    else:
        exists_check = query_one(
            """
            SELECT id FROM sales_checkins
            WHERE photo_filename = %s OR check_out_photo_filename = %s
            LIMIT 1
            """,
            (safe_name, safe_name)
        )
        if not exists_check:
            return error_response("Sales photo not found.", 404)

    filepath = os.path.join(Config.UPLOAD_FOLDER, safe_name)

    if os.path.exists(filepath):
        return send_from_directory(Config.UPLOAD_FOLDER, safe_name, mimetype='image/jpeg')

    try:
        ensure_selfie_table()
        row = query_one("SELECT image_data FROM selfie_storage WHERE filename = %s", (safe_name,))
        if row and row.get('image_data'):
            image_data = row['image_data']
            try:
                with open(filepath, 'wb') as f:
                    f.write(image_data)
            except Exception:
                pass
            return Response(image_data, mimetype='image/jpeg')
    except Exception as e:
        if current_app:
            current_app.logger.error(f"Error retrieving sales photo from persistent database: {e}")

    return error_response("Sales photo not found.", 404)

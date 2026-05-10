from flask import Flask, render_template, redirect, url_for, session, request, jsonify
import json, os
from datetime import datetime
from functools import wraps

app = Flask(__name__)
app.secret_key = 'foodcloud-premium-secret-xk9-2024'

DB_FILE = 'database.json'


def get_db():
    if not os.path.exists(DB_FILE):
        return {}
    with open(DB_FILE, encoding='utf-8') as f:
        return json.load(f)


def save_db(data):
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated


def get_current_user(db):
    if session.get('user_id'):
        return next((u for u in db.get('users', []) if u['id'] == session['user_id']), None)
    return None


def get_active_theme(db):
    active_id = db.get('settings', {}).get('active_theme', 'flame-orange')
    for t in db.get('themes', []):
        if t['id'] == active_id:
            return t
    if db.get('themes'):
        return db['themes'][0]
    return {
        'id': 'flame-orange', 'name': 'Flame Orange', 'name_bn': 'ফ্লেম অরেঞ্জ',
        'primary': '#ff6b00', 'primary_dark': '#e85d00',
        'gradient': 'linear-gradient(135deg,#ff6b00,#e85d00)',
        'glow': 'rgba(255,107,0,0.3)'
    }


# ─── PUBLIC ROUTES ──────────────────────────────────────────────────────────

@app.route('/')
def index():
    db = get_db()
    preview_id = request.args.get('preview_theme')
    theme = None
    if preview_id:
        theme = next((t for t in db.get('themes', []) if t['id'] == preview_id), None)
    if not theme:
        theme = get_active_theme(db)
    user = get_current_user(db)
    return render_template('index.html',
        products=db.get('products', []),
        categories=db.get('categories', []),
        reviews=db.get('reviews', []),
        settings=db.get('settings', {}),
        coupons=db.get('coupons', []),
        theme=theme,
        is_preview=bool(preview_id),
        user=user)


@app.route('/login', methods=['GET', 'POST'])
def user_login():
    if session.get('user_id'):
        return redirect(url_for('user_dashboard'))
    error = None
    next_url = request.args.get('next', '/')
    if request.method == 'POST':
        phone = request.form.get('phone', '').strip()
        password = request.form.get('password', '').strip()
        next_url = request.form.get('next', '/')
        db = get_db()
        user = next((u for u in db.get('users', [])
                     if u['phone'] == phone and u['password'] == password), None)
        if user:
            session['user_id'] = user['id']
            session['user_name'] = user['name']
            return redirect(next_url if next_url.startswith('/') else '/')
        error = 'ভুল ফোন নম্বর বা পাসওয়ার্ড। আবার চেষ্টা করুন।'
    return render_template('login.html', error=error, next_url=next_url)


@app.route('/register', methods=['GET', 'POST'])
def user_register():
    if session.get('user_id'):
        return redirect(url_for('user_dashboard'))
    error = None
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        phone = request.form.get('phone', '').strip()
        email = request.form.get('email', '').strip()
        password = request.form.get('password', '').strip()
        if not name or not phone or not password:
            error = 'সকল তথ্য সঠিকভাবে পূরণ করুন।'
        else:
            db = get_db()
            if next((u for u in db.get('users', []) if u['phone'] == phone), None):
                error = 'এই ফোন নম্বরে ইতিমধ্যে অ্যাকাউন্ট আছে।'
            else:
                uid = f"USR{str(len(db.get('users', [])) + 1).zfill(4)}"
                new_user = {
                    'id': uid, 'name': name, 'phone': phone,
                    'email': email, 'password': password,
                    'created_at': datetime.now().isoformat()
                }
                db.setdefault('users', []).append(new_user)
                save_db(db)
                session['user_id'] = uid
                session['user_name'] = name
                return redirect(url_for('user_dashboard'))
    return render_template('register.html', error=error)


@app.route('/logout')
def user_logout():
    session.pop('user_id', None)
    session.pop('user_name', None)
    return redirect('/')


@app.route('/dashboard')
def user_dashboard():
    if not session.get('user_id'):
        return redirect(url_for('user_login'))
    db = get_db()
    user = get_current_user(db)
    if not user:
        session.pop('user_id', None)
        return redirect(url_for('user_login'))
    orders = sorted(
        [o for o in db.get('orders', []) if o.get('user_id') == session['user_id']],
        key=lambda x: x.get('created_at', ''), reverse=True)
    theme = get_active_theme(db)
    total_spent = sum(int(o.get('total', 0)) for o in orders)
    delivered_count = sum(1 for o in orders if o.get('status') == 'delivered')
    active_count = sum(1 for o in orders if o.get('status') not in ['delivered', 'cancelled'])
    return render_template('dashboard.html', user=user, orders=orders, theme=theme,
        total_spent=total_spent, delivered_count=delivered_count, active_count=active_count)


@app.route('/track')
def track():
    db = get_db()
    theme = get_active_theme(db)
    order_id = request.args.get('id', '')
    return render_template('track.html', theme=theme, prefill_id=order_id)


# ─── APIS ──────────────────────────────────────────────────────────────────

@app.route('/api/track', methods=['POST'])
def api_track():
    data = request.get_json()
    oid = (data.get('order_id') or '').strip().upper()
    if not oid:
        return jsonify({'success': False, 'message': 'অর্ডার আইডি দিন'})
    db = get_db()
    order = next((o for o in db.get('orders', []) if o['id'] == oid), None)
    if not order:
        return jsonify({'success': False, 'message': 'অর্ডার পাওয়া যায়নি। আইডি চেক করুন।'})
    status_map = {
        'pending':          ('পেন্ডিং',         'অর্ডার পাওয়া হয়েছে, নিশ্চিতকরণের অপেক্ষায়।', 10),
        'confirmed':        ('নিশ্চিত',          'আপনার অর্ডার নিশ্চিত করা হয়েছে।', 30),
        'preparing':        ('প্রস্তুত হচ্ছে',   'আপনার খাবার তৈরি হচ্ছে।', 60),
        'out_for_delivery': ('ডেলিভারিতে',      'রাইডার আসছেন!', 85),
        'delivered':        ('পৌঁছে গেছে',      'ধন্যবাদ! খাবার পৌঁছে গেছে।', 100),
    }
    s = order.get('status', 'pending')
    label, msg, progress = status_map.get(s, ('অজানা', '', 0))
    payment_map = {
        'pending_verification': 'যাচাই বাকি',
        'verified': 'যাচাই হয়েছে',
        'failed': 'যাচাই ব্যর্থ'
    }
    return jsonify({'success': True, 'order': {
        'id': order['id'],
        'status': s,
        'status_label': label,
        'status_msg': msg,
        'progress': progress,
        'total': order.get('total', 0),
        'name': order.get('name', ''),
        'address': order.get('address', ''),
        'phone': order.get('phone', ''),
        'items': order.get('items', []),
        'created_at': order.get('created_at', ''),
        'payment_method': order.get('payment_method', 'bkash'),
        'payment_status': payment_map.get(order.get('payment_status', 'pending_verification'), 'যাচাই বাকি'),
        'bkash_txid': order.get('bkash_txid', ''),
        'lat': order.get('lat', ''),
        'lng': order.get('lng', ''),
    }})


@app.route('/api/order', methods=['POST'])
def place_order():
    if not session.get('user_id'):
        return jsonify({'success': False, 'require_login': True, 'message': 'লগইন করুন'})
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid data'}), 400
    db = get_db()
    oid = f"FC{datetime.now().strftime('%Y%m%d%H%M%S')}"
    order = {
        'id': oid,
        'user_id': session['user_id'],
        'name': data.get('name', ''),
        'phone': data.get('phone', ''),
        'address': data.get('address', ''),
        'lat': data.get('lat', ''),
        'lng': data.get('lng', ''),
        'items': data.get('items', []),
        'subtotal': data.get('subtotal', 0),
        'discount': data.get('discount', 0),
        'total': data.get('total', 0),
        'coupon': data.get('coupon', ''),
        'payment_method': 'bkash',
        'bkash_number': data.get('bkash_number', ''),
        'bkash_txid': data.get('bkash_txid', ''),
        'payment_status': 'pending_verification',
        'status': 'pending',
        'created_at': datetime.now().isoformat()
    }
    db.setdefault('orders', []).append(order)
    save_db(db)
    return jsonify({'success': True, 'order_id': oid})


@app.route('/order/<order_id>')
def order_confirm(order_id):
    db = get_db()
    order = next((o for o in db.get('orders', []) if o['id'] == order_id.upper()), None)
    if not order:
        return redirect('/')
    theme = get_active_theme(db)
    return render_template('order_confirm.html',
        order=order, theme=theme, settings=db.get('settings', {}))


@app.route('/api/coupon', methods=['POST'])
def check_coupon():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid data'}), 400
    code = data.get('code', '').strip().upper()
    total = data.get('total', 0)
    db = get_db()
    coupon = next((c for c in db.get('coupons', [])
                   if c['code'] == code and c.get('active', True)), None)
    if not coupon:
        return jsonify({'success': False, 'message': 'কুপনটি বৈধ নয়।'})
    if total < coupon.get('min_order', 0):
        return jsonify({'success': False,
                        'message': f"সর্বনিম্ন অর্ডার ৳{coupon['min_order']} হতে হবে।"})
    if coupon['type'] == 'flat':
        discount = coupon['value']
        msg = f"৳{discount} ছাড় পেয়েছেন!"
    else:
        discount = round(total * coupon['value'] / 100)
        msg = f"{coupon['value']}% ছাড়ে ৳{discount} সাশ্রয়!"
    return jsonify({'success': True, 'discount': discount, 'message': msg, 'code': code})


# ─── ADMIN ROUTES ──────────────────────────────────────────────────────────

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if session.get('admin_logged_in'):
        return redirect(url_for('admin_dashboard'))
    error = None
    if request.method == 'POST':
        db = get_db()
        admin = db.get('admin', {})
        if (request.form.get('username') == admin.get('username') and
                request.form.get('password') == admin.get('password')):
            session['admin_logged_in'] = True
            return redirect(url_for('admin_dashboard'))
        error = 'ভুল তথ্য। আবার চেষ্টা করুন।'
    return render_template('admin_login.html', error=error)


@app.route('/admin')
@admin_required
def admin_dashboard():
    db = get_db()
    orders = db.get('orders', [])
    products = db.get('products', [])
    users = db.get('users', [])
    total_revenue = sum(o.get('total', 0) for o in orders)
    pending_orders = sum(1 for o in orders if o.get('status') == 'pending')
    pending_payment = sum(1 for o in orders if o.get('payment_status') == 'pending_verification')
    recent_orders = sorted(orders, key=lambda x: x.get('created_at', ''), reverse=True)[:25]
    return render_template('admin_dashboard.html',
        orders=orders,
        recent_orders=recent_orders,
        products=products,
        users=users,
        coupons=db.get('coupons', []),
        themes=db.get('themes', []),
        active_theme=db.get('settings', {}).get('active_theme', 'flame-orange'),
        total_users=len(users),
        total_orders=len(orders),
        total_revenue=total_revenue,
        total_products=len(products),
        pending_orders=pending_orders,
        pending_payment=pending_payment)


@app.route('/admin/order/<order_id>/status', methods=['POST'])
@admin_required
def update_order_status(order_id):
    data = request.get_json()
    db = get_db()
    for o in db.get('orders', []):
        if o['id'] == order_id:
            o['status'] = data.get('status', o['status'])
            break
    save_db(db)
    return jsonify({'success': True})


@app.route('/admin/order/<order_id>/payment', methods=['POST'])
@admin_required
def update_payment_status(order_id):
    data = request.get_json()
    db = get_db()
    for o in db.get('orders', []):
        if o['id'] == order_id:
            o['payment_status'] = data.get('payment_status', o.get('payment_status'))
            break
    save_db(db)
    return jsonify({'success': True})


@app.route('/admin/theme/activate', methods=['POST'])
@admin_required
def activate_theme():
    data = request.get_json()
    theme_id = data.get('theme_id', 'flame-orange')
    db = get_db()
    db['settings']['active_theme'] = theme_id
    save_db(db)
    return jsonify({'success': True, 'theme_id': theme_id})


@app.route('/admin/logout')
def admin_logout():
    session.pop('admin_logged_in', None)
    return redirect(url_for('admin_login'))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)

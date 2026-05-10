from flask import Flask, render_template, redirect, url_for, session, request, jsonify
import json, os
from datetime import datetime
from functools import wraps

app = Flask(__name__)
app.secret_key = 'foodcloud-premium-secret-2024'

DB_FILE = 'database.json'


def get_db():
    if not os.path.exists(DB_FILE):
        seed_db()
    with open(DB_FILE, encoding='utf-8') as f:
        return json.load(f)


def save_db(data):
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def seed_db():
    pass


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated


@app.route('/')
def index():
    db = get_db()
    return render_template('index.html',
        products=db['products'],
        categories=db['categories'],
        reviews=db['reviews'],
        settings=db['settings'],
        coupons=db['coupons'])


@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if session.get('admin_logged_in'):
        return redirect(url_for('admin_dashboard'))
    error = None
    if request.method == 'POST':
        username = request.form.get('username', '')
        password = request.form.get('password', '')
        db = get_db()
        admin = db['admin']
        if username == admin['username'] and password == admin['password']:
            session['admin_logged_in'] = True
            session['admin_username'] = username
            return redirect(url_for('admin_dashboard'))
        error = 'ভুল ইউজারনেম বা পাসওয়ার্ড। আবার চেষ্টা করুন।'
    return render_template('admin_login.html', error=error)


@app.route('/admin')
@login_required
def admin_dashboard():
    db = get_db()
    orders = db.get('orders', [])
    products = db.get('products', [])
    total_orders = len(orders)
    total_revenue = sum(o.get('total', 0) for o in orders)
    total_products = len(products)
    pending_orders = sum(1 for o in orders if o.get('status') == 'pending')
    recent_orders = sorted(orders, key=lambda x: x.get('created_at', ''), reverse=True)[:10]
    return render_template('admin_dashboard.html',
        orders=orders,
        products=products,
        recent_orders=recent_orders,
        total_orders=total_orders,
        total_revenue=total_revenue,
        total_products=total_products,
        pending_orders=pending_orders,
        settings=db.get('settings', {}),
        categories=db.get('categories', []),
        coupons=db.get('coupons', []))


@app.route('/admin/logout')
def admin_logout():
    session.clear()
    return redirect(url_for('admin_login'))


@app.route('/admin/order/<order_id>/status', methods=['POST'])
@login_required
def update_order_status(order_id):
    data = request.get_json()
    db = get_db()
    for order in db['orders']:
        if order['id'] == order_id:
            order['status'] = data.get('status', 'pending')
            break
    save_db(db)
    return jsonify({'success': True})


@app.route('/api/order', methods=['POST'])
def place_order():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid data'}), 400
    db = get_db()
    order_id = f"FC{1000 + len(db['orders']) + 1}"
    order = {
        'id': order_id,
        'items': data.get('items', []),
        'total': data.get('total', 0),
        'name': data.get('name', ''),
        'phone': data.get('phone', ''),
        'address': data.get('address', ''),
        'coupon': data.get('coupon', ''),
        'discount': data.get('discount', 0),
        'status': 'pending',
        'created_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }
    db['orders'].append(order)
    save_db(db)
    return jsonify({'success': True, 'order_id': order_id})


@app.route('/api/coupon', methods=['POST'])
def check_coupon():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid data'}), 400
    code = data.get('code', '').upper().strip()
    total = float(data.get('total', 0))
    db = get_db()
    for coupon in db.get('coupons', []):
        if coupon['code'] == code and coupon.get('active', True):
            if total < coupon.get('min_order', 0):
                return jsonify({'success': False, 'message': f"সর্বনিম্ন অর্ডার ৳{coupon['min_order']}"})
            if coupon['type'] == 'flat':
                discount = min(coupon['value'], total)
            else:
                discount = int(total * coupon['value'] / 100)
            return jsonify({'success': True, 'discount': discount, 'message': coupon['message']})
    return jsonify({'success': False, 'message': 'কুপন কোড বৈধ নয়'})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)

from flask import Blueprint, request, jsonify, session

auth_bp = Blueprint('auth', __name__)

# بيانات المدير الثابتة
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'admin'

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        session['is_admin'] = True
        session['username'] = username
        return jsonify({'success': True, 'message': 'تم تسجيل الدخول بنجاح'})
    else:
        return jsonify({'success': False, 'message': 'اسم المستخدم أو كلمة المرور غير صحيحة'}), 401

@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True, 'message': 'تم تسجيل الخروج بنجاح'})

@auth_bp.route('/check-auth', methods=['GET'])
def check_auth():
    is_admin = session.get('is_admin', False)
    username = session.get('username', '')
    return jsonify({'is_admin': is_admin, 'username': username})


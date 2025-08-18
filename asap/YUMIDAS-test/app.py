# app.py
import eventlet
# 윈도우 + paho 충돌 방지: socket 패치는 끈다
eventlet.monkey_patch(os=True, time=True, select=True, socket=False, thread=True)

from flask import Flask, request, jsonify, render_template, send_from_directory, session, Blueprint, current_app
from flask_cors import CORS
from flask_socketio import SocketIO, join_room, leave_room, emit
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from dotenv import load_dotenv
import paho.mqtt.client as mqtt
import paho.mqtt.publish as publish
import json
import redis
import os
from datetime import datetime, timedelta
from statistics import mean
import threading
import socket as py_socket
import smtplib
from email.mime.text import MIMEText
import random
import string
from werkzeug.utils import secure_filename

# ----------------------- 환경설정 -----------------------
load_dotenv()

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.secret_key = os.getenv("SECRET_KEY", "dev")
# 업로드 제한 (원하면 조정)
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10MB

# 개발 편의 CORS (운영 시 정확한 origin으로 제한 권장)
CORS(app,
     supports_credentials=True,
     resources={r"/api/*": {"origins": [
         "http://localhost:3000",
         "http://127.0.0.1:3000"
     ]}})

EMAIL_ADDRESS = "yumidas95@gmail.com"
EMAIL_PASSWORD = "Software6974!!"

# ----------------------- DB 설정 -----------------------
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URL", "sqlite:///users.db")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)

# ----------------------- 모델 -----------------------
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), nullable=False)
    nickname = db.Column(db.String(80), unique=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(128), nullable=False)
    phone = db.Column(db.String(20))

class Farm(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    serial = db.Column(db.String(64), unique=True, nullable=False)
    name = db.Column(db.String(120))

class UserFarm(db.Model):
    __tablename__ = 'user_farm'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id', ondelete='CASCADE'), nullable=False)
    farm_id = db.Column(db.Integer, db.ForeignKey('farm.id', ondelete='CASCADE'), nullable=False)
    role = db.Column(db.String(20), default='member')  # owner / member
    __table_args__ = (
        db.UniqueConstraint('user_id', 'farm_id', name='uq_user_farm'),
    )

class SensorAverage(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    sensor_id = db.Column(db.String(50), index=True)
    average_value = db.Column(db.Float)
    farm_id = db.Column(db.Integer, db.ForeignKey('farm.id', ondelete='CASCADE'), nullable=False)

# ---------- [추가] 마켓 모델 ----------
class MarketListing(db.Model):
    __tablename__ = "market_listing"
    id = db.Column(db.Integer, primary_key=True)
    seller_id = db.Column(db.Integer, nullable=False)     # User.id 참조(외래키 생략)
    farm_id = db.Column(db.Integer, db.ForeignKey('farm.id'), nullable=True)

    title = db.Column(db.String(120), nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    unit_name = db.Column(db.String(20), default="개")

    available_qty = db.Column(db.Float, default=0.0)
    min_order_qty = db.Column(db.Float, default=1.0)

    # 카드에 보이는 라벨들
    weight_label = db.Column(db.String(80))       # "300g (1~2인용)"
    condition_text = db.Column(db.String(120))    # "무농약, 아주 싱싱해요!"
    harvest_label = db.Column(db.String(80))      # "오늘 아침"

    category = db.Column(db.String(50))
    variety = db.Column(db.String(80))
    location = db.Column(db.String(120))
    description = db.Column(db.Text)

    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    images = db.relationship("MarketImage", backref="listing", cascade="all,delete-orphan")

    def to_card(self):
        return dict(
            id=self.id,
            title=self.title,
            unit_price=self.unit_price,
            unit_name=self.unit_name,
            available_qty=self.available_qty,
            weight_label=self.weight_label,
            condition_text=self.condition_text,
            harvest_label=self.harvest_label,
            category=self.category,
            variety=self.variety,
            location=self.location,
            thumbnail=self.images[0].url if self.images else None,
            created_at=self.created_at.isoformat(),
        )

    def to_full(self):
        return dict(
            **self.to_card(),
            min_order_qty=self.min_order_qty,
            description=self.description,
            images=[im.to_dict() for im in self.images],
            seller_id=self.seller_id,
            is_active=self.is_active,
        )

class MarketImage(db.Model):
    __tablename__ = "market_image"
    id = db.Column(db.Integer, primary_key=True)
    listing_id = db.Column(db.Integer, db.ForeignKey("market_listing.id"), nullable=False)
    url = db.Column(db.String(255), nullable=False)
    order_index = db.Column(db.Integer, default=0)
    def to_dict(self):
        return dict(id=self.id, url=self.url, order_index=self.order_index)

class MarketChatRoom(db.Model):
    __tablename__ = "market_chat_room"
    id = db.Column(db.Integer, primary_key=True)
    listing_id = db.Column(db.Integer, nullable=False)
    seller_id = db.Column(db.Integer, nullable=False)
    buyer_id = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    __table_args__ = (db.UniqueConstraint("listing_id", "buyer_id", name="uq_room_listing_buyer"),)
    def to_dict(self):
        return dict(id=self.id, listing_id=self.listing_id, seller_id=self.seller_id,
                    buyer_id=self.buyer_id, created_at=self.created_at.isoformat(),
                    updated_at=self.updated_at.isoformat())

class MarketChatMessage(db.Model):
    __tablename__ = "market_chat_message"
    id = db.Column(db.Integer, primary_key=True)
    room_id = db.Column(db.Integer, db.ForeignKey("market_chat_room.id"), nullable=False)
    sender_id = db.Column(db.Integer, nullable=False)
    text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    room = db.relationship("MarketChatRoom", backref=db.backref("messages", cascade="all,delete-orphan"))
    def to_dict(self):
        return dict(id=self.id, room_id=self.room_id, sender_id=self.sender_id,
                    text=self.text, created_at=self.created_at.isoformat())

# ----------------------- Redis -----------------------
r = redis.StrictRedis(host=os.getenv("REDIS_HOST", "localhost"),
                      port=int(os.getenv("REDIS_PORT", "6379")),
                      db=int(os.getenv("REDIS_DB", "0")),
                      decode_responses=True)

# ----------------------- MQTT -----------------------
MQTT_BROKER = os.getenv("MQTT_BROKER", "127.0.0.1")      # 로컬 기본
MQTT_PORT   = int(os.getenv("MQTT_PORT", "1883"))
# 권장 토픽: smartfarm/<serial>/data
MQTT_TOPIC  = os.getenv("MQTT_TOPIC", "smartfarm/+/data")

# v2 콜백 API 명시
mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
required_keys = ["temperature", "humidity", "soildry", "waterlow", "lightvalue", "pumpactive"]

def _get_or_create_farm_by_serial(serial: str):
    farm = Farm.query.filter_by(serial=serial).first()
    if not farm:
        farm = Farm(serial=serial, name=f"Farm {serial}")
        db.session.add(farm)
        db.session.commit()
    return farm

def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print(f"MQTT connected to {MQTT_BROKER}:{MQTT_PORT}")
        client.subscribe(MQTT_TOPIC)
    else:
        print(f"MQTT connect failed: reason={reason_code}")

def on_disconnect(client, userdata, reason_code, properties=None):
    print(f"🔌 MQTT disconnected: reason={reason_code}")

def on_message(client, userdata, message):
    payload = message.payload.decode("utf-8")
    try:
        data = json.loads(payload)
        # 토픽에서 serial 추출 (smartfarm/<serial>/data)
        serial_from_topic = None
        try:
            parts = message.topic.split('/')
            serial_from_topic = parts[1]
        except Exception:
            pass
        # 페이로드에 serial 있으면 우선, 없으면 토픽에서
        serial = data.get('serial') or serial_from_topic
        if not serial:
            print("❗ serial 누락:", data)
            return

        if all(k in data for k in required_keys):
            print(f"[{serial}] 수신된 데이터:", data)
            # Redis 시리얼별 분리
            for key in required_keys:
                r.set(f"{serial}:sensor:{key}:latest", data[key])
                if isinstance(data[key], (int, float)):
                    r.rpush(f"{serial}:sensor:{key}:buffer", data[key])
                    r.ltrim(f"{serial}:sensor:{key}:buffer", -120, -1)
            # 해당 시리얼 룸에만 브로드캐스트
            socketio.emit('update_data', {"serial": serial, **data}, to=f"farm:{serial}")
        else:
            print("누락된 필드 있음:", data)
    except json.JSONDecodeError as e:
        print("JSON 디코딩 오류:", e)

mqtt_client.on_connect = on_connect
mqtt_client.on_disconnect = on_disconnect
mqtt_client.on_message = on_message
mqtt_client.reconnect_delay_set(min_delay=1, max_delay=30)

def mqtt_loop():
    print(f"MQTT connecting to {MQTT_BROKER}:{MQTT_PORT} ...")
    mqtt_client.connect_async(MQTT_BROKER, MQTT_PORT, keepalive=60)
    mqtt_client.loop_start()

# ----------------------- 공통 유틸 -----------------------
def get_current_user():
    uid = session.get("user_id")
    return User.query.get(uid) if uid else None

def user_can_access_farm(user_id, serial):
    farm = Farm.query.filter_by(serial=serial).first()
    if not farm:
        return False, None
    link = UserFarm.query.filter_by(user_id=user_id, farm_id=farm.id).first()
    return (link is not None), farm

# ----------------------- 인증 관련 API -----------------------
@app.route("/api/signup", methods=["POST"])
def api_signup():
    data = request.get_json()
    username = data.get("username")
    nickname = data.get("nickname")
    email = data.get("email")
    password = data.get("password")
    phone = data.get("phone")

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "message": "이미 존재하는 사용자입니다."}), 400
    if nickname and User.query.filter_by(nickname=nickname).first():
        return jsonify({"success": False, "message": "중복된 닉네임입니다."}), 400

    hashed_pw = bcrypt.generate_password_hash(password).decode('utf-8')
    new_user = User(username=username, email=email, password=hashed_pw, nickname=nickname, phone=phone)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"success": True, "message": "회원가입 성공"})

@app.route("/api/login", methods=["POST"])
def login():
    session.clear()
    data = request.get_json()
    user = User.query.filter_by(email=data.get("email")).first()
    if not user:
        return jsonify({"success": False, "message": "아이디를 확인하세요."}), 400
    if not bcrypt.check_password_hash(user.password, data.get("password", "")):
        return jsonify({"success": False, "message": "비밀번호가 틀렸습니다."}), 400
    session["user_id"] = user.id
    return jsonify({"success": True, "message": "로그인 성공"})

@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"success": True, "message": "로그아웃 완료"})

@app.route("/api/check", methods=["GET"])
def api_check():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"loggedIn": False})
    user = User.query.get(user_id)
    return jsonify({"loggedIn": True, "username": user.nickname})

# ----------------------- 스마트팜 등록/목록 API -----------------------
@app.route("/api/my-farms", methods=["GET"])
def get_my_farms():
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    farms = (
        db.session.query(Farm)
        .join(UserFarm, UserFarm.farm_id == Farm.id)
        .filter(UserFarm.user_id == user.id)
        .all()
    )
    farm_list = [{"serial": f.serial, "name": f.name} for f in farms]
    return jsonify({"success": True, "farms": farm_list}), 200

@app.route("/api/smartfarm/register", methods=["POST"])
def register_smartfarm():
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    data = request.get_json()
    serial = (data.get("serial") or "").strip()
    name = (data.get("name") or "").strip()
    if not serial:
        return jsonify({"success": False, "message": "시리얼 번호를 입력해주세요."}), 400
    try:
        farm = Farm.query.filter_by(serial=serial).first()
        if not farm:
            farm = Farm(serial=serial, name=name)
            db.session.add(farm)
            db.session.commit()
        if UserFarm.query.filter_by(user_id=user.id, farm_id=farm.id).first():
            return jsonify({"success": False, "message": "이미 등록된 스마트팜입니다."}), 400
        db.session.add(UserFarm(user_id=user.id, farm_id=farm.id, role="owner"))
        db.session.commit()
        return jsonify({"success": True, "message": "스마트팜이 성공적으로 등록되었습니다.",
                        "farm": {"serial": farm.serial, "name": farm.name}}), 201
    except Exception as e:
        print("오류:", e)
        return jsonify({"success": False, "message": "서버 오류"}), 500

# ----------------------- 센서 상태/제어 API (시리얼 필요) -----------------------
@app.route('/api/sensor/<sensor_id>/state', methods=['GET'])
def get_sensor_state(sensor_id):
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    serial = request.args.get("serial")
    if not serial:
        return jsonify({"error": "serial 파라미터 필요"}), 400
    ok, _ = user_can_access_farm(user.id, serial)
    if not ok:
        return jsonify({"error": "해당 팜 접근 권한 없음"}), 403
    value = r.get(f"{serial}:sensor:{sensor_id}:latest")
    if value is None:
        return jsonify({"error": "No recent value"}), 404
    try:
        parsed = json.loads(value)
    except:
        parsed = value
    if sensor_id in ["soildry", "waterlow", "pumpactive"]:
        return jsonify({"isOn": str(parsed) == "1"})
    else:
        try:
            return jsonify({"value": float(parsed)})
        except:
            return jsonify({"value": parsed})

@app.route('/api/sensor/<sensor_id>/on', methods=['POST'])
def turn_on(sensor_id):
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    data = request.get_json()
    serial = data.get("serial")
    if not serial:
        return jsonify({"success": False, "message": "serial 필요"}), 400
    ok, _ = user_can_access_farm(user.id, serial)
    if not ok:
        return jsonify({"success": False, "message": "권한 없음"}), 403
    command = {"id": sensor_id, "command": 1, "serial": serial}
    publish.single(f"smartfarm/{serial}/control", json.dumps(command), hostname=MQTT_BROKER, port=MQTT_PORT)
    return jsonify({"success": True, "isOn": True})

@app.route('/api/sensor/<sensor_id>/off', methods=['POST'])
def turn_off(sensor_id):
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    data = request.get_json()
    serial = data.get("serial")
    if not serial:
        return jsonify({"success": False, "message": "serial 필요"}), 400
    ok, _ = user_can_access_farm(user.id, serial)
    if not ok:
        return jsonify({"success": False, "message": "권한 없음"}), 403
    command = {"id": sensor_id, "command": 0, "serial": serial}
    publish.single(f"smartfarm/{serial}/control", json.dumps(command), hostname=MQTT_BROKER, port=MQTT_PORT)
    return jsonify({"success": True, "isOn": False})

# ----------------------- 그래프/요약 API (팜별) -----------------------
@app.route("/api/sensor-data/<sensor_id>", methods=["GET"])
def get_sensor_graph(sensor_id):
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    serial = request.args.get("serial")
    date_str = request.args.get("date")
    if not serial or not date_str:
        return jsonify({"error": "serial과 date 필요"}), 400
    ok, farm = user_can_access_farm(user.id, serial)
    if not ok:
        return jsonify({"error": "권한 없음"}), 403
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d") + timedelta(hours=9)
        start = datetime.combine(target_date, datetime.min.time()) + timedelta(hours=9)
        end = datetime.combine(target_date, datetime.max.time()) + timedelta(hours=9)
        results = (
            SensorAverage.query
            .filter(SensorAverage.sensor_id == sensor_id)
            .filter(SensorAverage.farm_id == farm.id)
            .filter(SensorAverage.timestamp >= start)
            .filter(SensorAverage.timestamp <= end)
            .order_by(SensorAverage.timestamp.asc())
            .all()
        )
        return jsonify({
            "data": [{"timestamp": r.timestamp.isoformat(), "value": r.average_value} for r in results]
        })
    except Exception as e:
        print("🔥 그래프용 데이터 API 오류:", e)
        return jsonify({"error": "그래프 데이터를 가져오지 못했습니다."}), 500

@app.route("/api/sensor-summary/<sensor_id>", methods=["GET"])
def get_sensor_summary(sensor_id):
    user = get_current_user()
    if not user:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    serial = request.args.get("serial")
    date_str = request.args.get("date")
    if not serial or not date_str:
        return jsonify({"error": "serial과 date 필요"}), 400
    ok, farm = user_can_access_farm(user.id, serial)
    if not ok:
        return jsonify({"error": "권한 없음"}), 403
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d") + timedelta(hours=9)
        start = datetime.combine(target_date, datetime.min.time()) + timedelta(hours=9)
        end = datetime.combine(target_date, datetime.max.time()) + timedelta(hours=9)
        values = (
            db.session.query(SensorAverage.average_value)
            .filter(SensorAverage.sensor_id == sensor_id)
            .filter(SensorAverage.farm_id == farm.id)
            .filter(SensorAverage.timestamp >= start)
            .filter(SensorAverage.timestamp <= end)
            .all()
        )
        flat_values = [v[0] for v in values]
        if not flat_values:
            return jsonify({"average": "-", "highest": "-", "lowest": "-"})
        return jsonify({
            "average": round(mean(flat_values), 2),
            "highest": max(flat_values),
            "lowest": min(flat_values)
        })
    except Exception as e:
        print("🔥 요약값 API 오류:", e)
        return jsonify({"error": "요약 데이터를 가져오지 못했습니다."}), 500

# ----------------------- 기타 API (이메일/계정 등) -----------------------
def send_reset_email(to_email, temp_password):
    msg = MIMEText(f"임시 비밀번호는 다음과 같습니다:\n\n{temp_password}\n\n로그인 후 비밀번호를 꼭 변경해주세요.")
    msg['Subject'] = 'ASAP 스마트팜 임시 비밀번호 안내'
    msg['From'] = EMAIL_ADDRESS
    msg['To'] = to_email
    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as e:
        print("이메일 전송 실패:", e)
        return False

def generate_temp_password(length=10):
    chars = string.ascii_letters + string.digits
    return ''.join(random.choice(chars) for _ in range(length))

@app.route("/api/find-id", methods=["POST"])
def find_id_by_phone():
    data = request.get_json()
    phone = data.get("phone")
    if not phone:
        return jsonify({"success": False, "message": "전화번호가 제공되지 않았습니다."}), 400
    user = User.query.filter_by(phone=phone).first()
    if user:
        return jsonify({"success": True, "email": user.email})
    else:
        return jsonify({"success": False, "message": "해당 전화번호로 등록된 계정이 없습니다."}), 404

@app.route("/api/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json()
    email = data.get("email")
    if not email:
        return jsonify({"success": False, "message": "이메일이 제공되지 않았습니다."}), 400
    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"success": False, "message": "해당 이메일로 등록된 계정이 없습니다."}), 404
    temp_pw = generate_temp_password()
    user.password = bcrypt.generate_password_hash(temp_pw).decode('utf-8')
    db.session.commit()
    if send_reset_email(email, temp_pw):
        return jsonify({"success": True, "message": "임시 비밀번호가 이메일로 발송되었습니다."})
    else:
        return jsonify({"success": False, "message": "이메일 발송에 실패했습니다."}), 500

@app.route("/api/change-password", methods=["POST"])
def change_password():
    if "user_id" not in session:
        return jsonify({"success": False, "message": "로그인 상태가 아닙니다."}), 401
    data = request.get_json()
    current_password = data.get("currentPassword")
    new_password = data.get("newPassword")
    if not current_password or not new_password:
        return jsonify({"success": False, "message": "모든 항목을 입력해주세요."}), 400
    user = User.query.get(session["user_id"])
    if not user:
        return jsonify({"success": False, "message": "사용자를 찾을 수 없습니다."}), 404
    if not bcrypt.check_password_hash(user.password, current_password):
        return jsonify({"success": False, "message": "현재 비밀번호가 틀렸습니다."}), 403
    user.password = bcrypt.generate_password_hash(new_password).decode("utf-8")
    db.session.commit()
    return jsonify({"success": True, "message": "비밀번호가 성공적으로 변경되었습니다."})

@app.route("/api/user-info", methods=["GET"])
def get_user_info():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "사용자를 찾을 수 없습니다."}), 404
    return jsonify({"success": True, "user": {"email": user.email, "password": "********", "phone": user.phone}})

@app.route("/api/user-password", methods=["POST"])
def get_user_password():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    data = request.get_json()
    confirm_email = data.get("email")
    user = User.query.get(user_id)
    if not user or user.email != confirm_email:
        return jsonify({"success": False, "message": "사용자 정보가 일치하지 않습니다."}), 403
    return jsonify({"success": True, "password": user.password})

@app.route("/api/delete-user", methods=["POST"])
def delete_user():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "로그인이 필요합니다."}), 401
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "사용자를 찾을 수 없습니다."}), 404
    db.session.delete(user)
    db.session.commit()
    session.clear()
    return jsonify({"success": True, "message": "회원 탈퇴가 완료되었습니다."})

@app.route("/api/network-info", methods=["GET"])
def get_network_info():
    try:
        s = py_socket.socket(py_socket.AF_INET, py_socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        device_ip = s.getsockname()[0]
        s.close()
        client_ip = request.headers.get("X-Forwarded-For", request.remote_addr)
        return jsonify({
            "isConnected": True,
            "networkName": "ASAP_WIFI",
            "smartFarmIP": device_ip,
            "ipv4": client_ip,
            "dhcpEnabled": True,
            "gateway": "192.168.0.1",
            "dns": "8.8.8.8"
        })
    except Exception as e:
        return jsonify({"error": f"네트워크 정보 수집 실패: {str(e)}"}), 500

# ----------------------- [추가] ASAP Market 블루프린트 -----------------------
market_bp = Blueprint("market", __name__, url_prefix="/api/market")

def _current_user_id():
    u = get_current_user()
    return u.id if u else None

@market_bp.get("/listings")
def list_listings():
    q = request.args.get("q", type=str)
    category = request.args.get("category", type=str)
    region = request.args.get("region", type=str)
    page = request.args.get("page", 1, type=int)
    size = request.args.get("size", 20, type=int)
    sort = request.args.get("sort", "recent", type=str)

    query = MarketListing.query.filter(MarketListing.is_active.is_(True))
    if q:
        like = f"%{q}%"
        query = query.filter(
            db.or_(
                MarketListing.title.ilike(like),
                MarketListing.description.ilike(like),
                MarketListing.variety.ilike(like),
                MarketListing.condition_text.ilike(like),
            )
        )
    if category:
        query = query.filter(MarketListing.category == category)
    if region:
        query = query.filter(MarketListing.location.ilike(f"%{region}%"))

    if sort == "price_asc":
        query = query.order_by(MarketListing.unit_price.asc())
    elif sort == "price_desc":
        query = query.order_by(MarketListing.unit_price.desc())
    else:
        query = query.order_by(MarketListing.created_at.desc())

    items = query.paginate(page=page, per_page=size, error_out=False)
    return jsonify({"page": items.page, "pages": items.pages, "total": items.total,
                    "items": [x.to_card() for x in items.items]})

@market_bp.post("/listings")
def create_listing():
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    data = request.get_json() or {}
    try:
        title = (data.get("title") or "").strip()
        unit_price = float(data["unit_price"])
        available_qty = float(data.get("available_qty") or 0)
    except Exception:
        return jsonify({"error": "invalid_fields"}), 400
    if not title:
        return jsonify({"error": "title_required"}), 400

    lst = MarketListing(
        seller_id=uid,
        farm_id=data.get("farm_id"),
        title=title,
        unit_price=unit_price,
        unit_name=(data.get("unit_name") or "개"),
        available_qty=available_qty,
        min_order_qty=float(data.get("min_order_qty") or 1),
        weight_label=data.get("weight_label"),
        condition_text=data.get("condition_text"),
        harvest_label=data.get("harvest_label"),
        category=data.get("category"),
        variety=data.get("variety"),
        location=data.get("location"),
        description=data.get("description"),
        is_active=True,
    )
    db.session.add(lst)
    db.session.commit()
    return jsonify({"id": lst.id}), 201

@market_bp.get("/listings/<int:listing_id>")
def get_listing(listing_id):
    lst = MarketListing.query.get_or_404(listing_id)
    return jsonify(lst.to_full())

@market_bp.put("/listings/<int:listing_id>")
def update_listing(listing_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    lst = MarketListing.query.get_or_404(listing_id)
    if lst.seller_id != uid:
        return jsonify({"error": "forbidden"}), 403

    data = request.get_json() or {}
    for k in ["title","unit_name","weight_label","condition_text","harvest_label","category","variety","location","description"]:
        if k in data: setattr(lst, k, (data[k] or None))
    for k in ["unit_price","available_qty","min_order_qty"]:
        if k in data and data[k] is not None:
            try: setattr(lst, k, float(data[k]))
            except: return jsonify({"error": f"invalid_{k}"}), 400
    db.session.commit()
    return jsonify({"ok": True})

@market_bp.delete("/listings/<int:listing_id>")
def deactivate_listing(listing_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    lst = MarketListing.query.get_or_404(listing_id)
    if lst.seller_id != uid:
        return jsonify({"error": "forbidden"}), 403
    lst.is_active = False
    db.session.commit()
    return jsonify({"ok": True})

@market_bp.post("/listings/<int:listing_id>/images")
def upload_images(listing_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    lst = MarketListing.query.get_or_404(listing_id)
    if lst.seller_id != uid:
        return jsonify({"error": "forbidden"}), 403

    files = request.files.getlist("files")
    if not files:
        return jsonify({"error": "no_files"}), 400

    upload_dir = os.path.join(current_app.static_folder, "market", str(listing_id))
    os.makedirs(upload_dir, exist_ok=True)

    next_idx = (max([im.order_index for im in lst.images]) + 1) if lst.images else 0
    saved = []
    for f in files:
        fn = secure_filename(f.filename or f"img_{int(datetime.utcnow().timestamp())}.jpg")
        path = os.path.join(upload_dir, fn)
        f.save(path)
        url = f"/static/market/{listing_id}/{fn}"
        db.session.add(MarketImage(listing_id=listing_id, url=url, order_index=next_idx))
        next_idx += 1
        saved.append(url)
    db.session.commit()
    return jsonify({"urls": saved})

# ---- 채팅 HTTP API ----
@market_bp.post("/listings/<int:listing_id>/chat")
def open_chat(listing_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    lst = MarketListing.query.get_or_404(listing_id)
    if uid == lst.seller_id:
        return jsonify({"error": "seller_cannot_open_as_buyer"}), 400
    room = MarketChatRoom.query.filter_by(listing_id=listing_id, buyer_id=uid).first()
    if not room:
        room = MarketChatRoom(listing_id=listing_id, seller_id=lst.seller_id, buyer_id=uid)
        db.session.add(room)
        db.session.commit()
    return jsonify(room.to_dict())

@market_bp.get("/chats")
def my_chat_rooms():
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    rooms = MarketChatRoom.query.filter(
        db.or_(MarketChatRoom.seller_id == uid, MarketChatRoom.buyer_id == uid)
    ).order_by(MarketChatRoom.updated_at.desc()).all()
    def summarize(room: MarketChatRoom):
        last = MarketChatMessage.query.filter_by(room_id=room.id).order_by(MarketChatMessage.id.desc()).first()
        return dict(**room.to_dict(), last_message=last.to_dict() if last else None)
    return jsonify([summarize(r) for r in rooms])

@market_bp.get("/chats/<int:room_id>/messages")
def list_messages(room_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    room = MarketChatRoom.query.get_or_404(room_id)
    if uid not in (room.seller_id, room.buyer_id):
        return jsonify({"error": "forbidden"}), 403
    after_id = request.args.get("after_id", type=int)
    q = MarketChatMessage.query.filter_by(room_id=room.id)
    if after_id: q = q.filter(MarketChatMessage.id > after_id)
    msgs = q.order_by(MarketChatMessage.id.asc()).limit(200).all()
    return jsonify([m.to_dict() for m in msgs])

@market_bp.post("/chats/<int:room_id>/messages")
def send_message_http(room_id):
    uid = _current_user_id()
    if not uid:
        return jsonify({"error": "unauthorized"}), 401
    room = MarketChatRoom.query.get_or_404(room_id)
    if uid not in (room.seller_id, room.buyer_id):
        return jsonify({"error": "forbidden"}), 403
    data = request.get_json() or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "empty_text"}), 400
    msg = MarketChatMessage(room_id=room.id, sender_id=uid, text=text)
    db.session.add(msg)
    room.updated_at = datetime.utcnow()
    db.session.commit()
    socketio.emit("chat_message", msg.to_dict(), room=f"market_room_{room.id}", namespace="/market")
    return jsonify(msg.to_dict()), 201

# 블루프린트 등록
app.register_blueprint(market_bp)

# ----------------------- 정적/리액트 -----------------------
@app.route("/")
def serve_react():
    return render_template("index.html")

@app.route('/<path:path>', methods=['GET'])
def serve_static_files(path):
    if os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return render_template("index.html")

# ----------------------- 집계 스레드 -----------------------
def store_hourly_averages():
    with app.app_context():
        while True:
            eventlet.sleep(60)
            try:
                serials = set()
                for k in r.scan_iter("*:sensor:temperature:buffer"):
                    serials.add(k.split(":")[0])
                for serial in serials:
                    farm = _get_or_create_farm_by_serial(serial)
                    for key in ["temperature", "humidity"]:
                        buffer = r.lrange(f"{serial}:sensor:{key}:buffer", 0, -1)
                        if not buffer:
                            continue
                        try:
                            avg = mean(map(float, buffer))
                            kst_time = datetime.utcnow() + timedelta(hours=9)
                            db.session.add(SensorAverage(
                                sensor_id=key,
                                average_value=avg,
                                timestamp=kst_time,
                                farm_id=farm.id
                            ))
                            db.session.commit()
                            print(f"[DB][{serial}] {key} 평균 저장: {avg:.2f}")
                        except Exception as e:
                            print(f"[DB 오류][{serial}] {key} 저장 실패:", e)
            except Exception as e:
                print("집계 루프 오류:", e)

# ----------------------- Socket.IO -----------------------
# eventlet socket 패치를 끄고 있어서, 여기선 threading 모드 사용 권장
socketio = SocketIO(
    app,
    async_mode='threading',
    cors_allowed_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5000", "http://127.0.0.1:5000" ]
)

@socketio.on('connect')
def on_connect():
    print("✅ socket connected")

@socketio.on('disconnect')
def on_disconnect():
    print("🔌 socket disconnected")

@socketio.on('join_farm')
def on_join_farm(data):
    user = get_current_user()
    if not user:
        print("❌ join_farm: not logged in")
        return
    serial = (data or {}).get('serial')
    if not serial:
        print("❌ join_farm: serial required")
        return
    ok, _farm = user_can_access_farm(user.id, serial)
    if not ok:
        print(f"❌ join_farm: no access to {serial}")
        return
    join_room(f"farm:{serial}")
    print(f"✅ joined room farm:{serial} by user {user.id}")

# ---------- [추가] 마켓 채팅용 네임스페이스 ----------
@socketio.on("join", namespace="/market")
def market_join(data):
    room_id = int((data or {}).get("room_id", 0))
    if not room_id: 
        emit("error", {"error": "room_id required"})
        return
    join_room(f"market_room_{room_id}")
    emit("joined", {"room_id": room_id})

@socketio.on("leave", namespace="/market")
def market_leave(data):
    room_id = int((data or {}).get("room_id", 0))
    if not room_id: 
        emit("error", {"error": "room_id required"})
        return
    leave_room(f"market_room_{room_id}")
    emit("left", {"room_id": room_id})

@socketio.on("send_message", namespace="/market")
def market_ws_send(data):
    # 세션 인증 사용
    user = get_current_user()
    if not user:
        emit("error", {"error": "unauthorized"})
        return
    room_id = int((data or {}).get("room_id", 0))
    text = (data or {}).get("text", "").strip()
    if not room_id or not text:
        emit("error", {"error": "invalid_params"})
        return
    room = MarketChatRoom.query.get(room_id)
    if not room or user.id not in (room.seller_id, room.buyer_id):
        emit("error", {"error": "forbidden"})
        return
    msg = MarketChatMessage(room_id=room_id, sender_id=user.id, text=text)
    db.session.add(msg)
    room.updated_at = datetime.utcnow()
    db.session.commit()
    emit("chat_message", msg.to_dict(), room=f"market_room_{room_id}")

# ----------------------- 실행 -----------------------
if __name__ == '__main__':
    with app.app_context():
        db.create_all()  # 모든 테이블 생성 (마켓 테이블 포함)
    mqtt_loop()
    threading.Thread(target=store_hourly_averages, daemon=True).start()
    socketio.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "5000")),
                 debug=True, use_reloader=False)

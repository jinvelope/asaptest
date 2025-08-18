import paho.mqtt.client as mqtt
import json

MQTT_BROKER = "43.201.68.69"
MQTT_PORT = 1883
MQTT_TOPIC = "smartfarm/control"

def execute_control(cmd):
    """
    주어진 제어 명령어(cmd)에 따라 MQTT로 제어 메시지 전송.
    예: cmd = "pump_on" 또는 "pump_off"
    """
    cmd_list_positive = ["워터펌프 작동",
    "펌프 작동",
    "워터펌프 작동해",
    "펌프 작동해",
    "워터펌프 켜줘",
    "펌프 켜줘",
    "워터펌프 켜",
    "펌프 켜"]
    cmd_list_negative = [ "워터펌프 중지",
    "펌프 중지",
    "워터펌프 중지해",
    "펌프 중지해",
    "워터펌프 꺼",
    "펌프 꺼",
    "워터펌프 작동중지",
    "펌프 작동중지",
    "워터펌프 작동 중지",
    "펌프 작동 중지"]
    
    cmd = str(cmd)
    mqtt_cmd = {}

    # 1. 명령어 매핑
    if cmd in cmd_list_positive:
        mqtt_cmd = {"id": "pumpactive", "command": 1}
    elif cmd in cmd_list_negative:
        mqtt_cmd = {"id": "pumpactive", "command": 0}
    else:
        return f"[실패] 알 수 없는 제어 명령: {cmd}"

    try:
        # 2. MQTT 발행
        client = mqtt.Client()
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.publish(MQTT_TOPIC, json.dumps(mqtt_cmd))
        client.disconnect()

        return f"[성공] 명령 전송 완료: {cmd}"
    except Exception as e:
        return f"[실패] MQTT 전송 중 오류: {e}"

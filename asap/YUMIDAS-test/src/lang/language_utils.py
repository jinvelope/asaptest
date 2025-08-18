# lang.py  – 자연어 처리 모듈
from rapidfuzz import process, fuzz

# 1) 제어 명령어 리스트 (띄어쓰기 포함)
CONTROL_COMMANDS = [
    "온도 높여줘",
    "온도를 높여줘",
    "온도 올려줘",
    "온도를 올려줘",
    "온도 좀 높여줘",
    "온도를 좀 높여줘",
    "온도 좀 올려줘",
    "온도를 좀 올려줘",
    "온도 높여주세요",
    "온도를 높여주세요",
    "온도 올려주세요",
    "온도를 올려주세요",
    "온도 좀 높여주세요",
    "온도를 좀 높여주세요",
    "온도 좀 올려주세요",
    "온도를 좀 올려주세요",
    "온도 높여",
    "온도를 높여",
    "온도 올려",
    "온도를 올려",
    "온도 낮춰줘",
    "온도를 낮춰줘",
    "온도 내려줘",
    "온도를 내려줘",
    "온도 좀 낮춰줘",
    "온도를 좀 낮춰줘",
    "온도 좀 내려줘",
    "온도를 좀 내려줘",
    "온도 낮춰주세요",
    "온도를 낮춰주세요",
    "온도 내려주세요",
    "온도를 내려주세요",
    "온도 좀 낮춰주세요",
    "온도를 좀 낮춰주세요",
    "온도 좀 내려주세요",
    "온도를 좀 내려주세요",
    "온도 낮춰",
    "온도를 낮춰",
    "온도 내려",
    "온도를 내려",
    
    # 습도 관련 명령어
    "습도 높여줘",
    "습도를 높여줘",
    "습도 올려줘",
    "습도를 올려줘",
    "습도 좀 높여줘",
    "습도를 좀 높여줘",
    "습도 좀 올려줘",
    "습도를 좀 올려줘",
    "습도 높여주세요",
    "습도를 높여주세요",
    "습도 올려주세요",
    "습도를 올려주세요",
    "습도 좀 높여주세요",
    "습도를 좀 높여주세요",
    "습도 좀 올려주세요",
    "습도를 좀 올려주세요",
    "습도 높여",
    "습도를 높여",
    "습도 올려",
    "습도를 올려",
    "습도 낮춰줘",
    "습도를 낮춰줘",
    "습도 내려줘",
    "습도를 내려줘",
    "습도 좀 낮춰줘",
    "습도를 좀 낮춰줘",
    "습도 좀 내려줘",
    "습도를 좀 내려줘",
    "습도 낮춰주세요",
    "습도를 낮춰주세요",
    "습도 내려주세요",
    "습도를 내려주세요",
    "습도 좀 낮춰주세요",
    "습도를 좀 낮춰주세요",
    "습도 좀 내려주세요",
    "습도를 좀 내려주세요",
    "습도 낮춰",
    "습도를 낮춰",
    "습도 내려",
    "습도를 내려",

    #워터펌프
    "워터펌프 작동",
    "펌프 작동",
    "워터펌프 작동해",
    "펌프 작동해",
    "워터펌프 켜줘",
    "펌프 켜줘",
    "워터펌프 켜",
    "펌프 켜",
    "워터펌프 중지",
    "펌프 중지",
    "워터펌프 중지해",
    "펌프 중지해",
    "워터펌프 꺼",
    "펌프 꺼",
    "워터펌프 작동중지",
    "펌프 작동중지",
    "워터펌프 작동 중지",
    "펌프 작동 중지"
]

# 2) 퍼지 매칭 임계값
MATCH_THRESHOLD = 80

# 3) 띄어쓰기 제거 버전 미리 생성
_NORMALIZED_COMMANDS = [cmd.replace(" ", "") for cmd in CONTROL_COMMANDS]

def match_control_command(user_input: str) -> str | None:
    """
    1) 원본 CONTROL_COMMANDS에 대해 fuzz.partial_ratio 매칭
    2) 통과 못하면, 공백 제거 후 _NORMALIZED_COMMANDS에 fuzz.partial_ratio 매칭
    둘 중 어느 하나라도 threshold를 넘으면 실제 CONTROL_COMMANDS 값을 반환
    """
    # 1) 원본 리스트 매칭
    best_org, score_org, _ = process.extractOne(
        user_input, CONTROL_COMMANDS, scorer=fuzz.partial_ratio
    )
    if score_org >= MATCH_THRESHOLD:
        print(score_org, best_org)
        return best_org

    # 2) 공백 제거 후 매칭
    normalized_input = user_input.replace(" ", "")
    best_norm, score_norm, idx_norm = process.extractOne(
        normalized_input, _NORMALIZED_COMMANDS,
        scorer=fuzz.partial_ratio,
        processor=None  # 이미 수동으로 정제했으니 processor 끔
    )
    if score_norm >= MATCH_THRESHOLD:
        # idx_norm는 _NORMALIZED_COMMANDS의 인덱스 → 원본 리스트에서 같은 위치의 값 반환
        print(score_norm, CONTROL_COMMANDS[idx_norm])
        return CONTROL_COMMANDS[idx_norm]

    return None

def is_question_form(user_input: str) -> bool:
    """
    '알려', '얼마나', '어때', '?', '무엇' 등 질문형 지시어가 있으면 True.
    """
    indicators = ["알려", "얼마나", "어때", "어떻게", "?", "무엇", "뭐", "왜"]
    return any(ind in user_input for ind in indicators)

def is_farming_question(user_input: str) -> bool:
    """
    농사 관련 키워드가 포함되어 있으면 True.
    (여기서는 단순 포함으로 처리)
    """
    farming_keywords = [
        "상추", "농사", "비료", "작물",
        "수확", "파종", "스마트팜", "온실", "재배"
    ]
    lower = user_input.lower()
    return any(kw in lower for kw in farming_keywords)

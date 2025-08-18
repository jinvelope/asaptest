# run_chat.py
from src.chatbot import chat
from src.llm.llm_connector import summarize_history
import sys

# 테스트 메시지 셋
TEST_MESSAGES = [
    # 1. 제어 명령어 테스트
    "온도 높여줘",  # 정확한 명령어
    "온도를 높여줘?",  # 유사 명령어
    "온도좀 올려줘",  # 띄어쓰기 없는 명령어
    
    # 2. 농사 관련 질문 테스트
    "상추가 잘 자라는 온도는?",  # 기본적인 농사 질문
    "상추 재배할 때 물은 얼마나 줘야 하나요?",  # 구체적인 농사 질문
    "오늘 날씨 어때?",  # 농사 관련이 아닌 질문
    
    # 3. 복합적인 대화 테스트
    "상추가 잘 자라는 온도는?",  # 첫 번째 질문
    "그럼 습도는 어떻게 해야 하나요?",  # 이전 대화 문맥 활용
    "온도 높여줘",  # 대화 중간에 제어 명령
    "상추가 시들어요",  # 문제 상황 질문
]

def run_test_mode():
    """테스트 모드로 실행"""
    print("\n🧪 테스트 모드 시작")
    print("="*50)
    
    # 대화 이력을 저장할 리스트
    chat_history = []
    
    for i, msg in enumerate(TEST_MESSAGES, 1):
        print(f"\n📝 테스트 {i}/{len(TEST_MESSAGES)}")
        print(f"💬 테스트 메시지: {msg}")
        print("-"*50)
        
        answer = chat(msg)
        print(f"\n🤖 최종 응답: {answer}")
        
        # 대화 이력에 추가
        chat_history.append((msg, answer))
        
        # 대화 이력 요약 (최대 5개 대화 유지)
        if len(chat_history) > 5:
            chat_history = chat_history[-5:]
        summarize_history(chat_history)
        
        print("="*50)
        
        if i < len(TEST_MESSAGES):
            input("\n다음 테스트를 위해 Enter를 누르세요...")

def run_interactive_mode():
    """대화형 모드로 실행"""
    print("🌱 농사봇에 오신 걸 환영합니다! (종료하려면 'exit' 입력)")
    
    # 대화 이력을 저장할 리스트
    chat_history = []
    
    while True:
        question = input("\n🧑 질문: ")
        if question.lower() in ["exit", "quit"]:
            print("👋 종료합니다!")
            break
        
        answer = chat(question)
        print("🤖 응답:", answer)
        
        # 대화 이력에 추가
        chat_history.append((question, answer))
        
        # 대화 이력 요약 (최대 5개 대화 유지)
        if len(chat_history) > 5:
            chat_history = chat_history[-5:]
        summarize_history(chat_history)

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        run_test_mode()
    else:
        run_interactive_mode()

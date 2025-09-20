import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ArrowUpCircle from "../../components/webpage/ArrowUpCircle";
import Header from "../../components/webpage/Header";
import "./Chat.css";

const Chat = () => {
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { state } = useLocation();        
  const product = state?.product;

  // 메시지 전송 (async/await fetch API)
  const handleSendMessage = async () => {
    if (!message.trim()) return;

    try {
      const res = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      if (!res.ok) {
        console.error("메시지 전송 실패:", res.statusText);
        return;
      }

      const data = await res.json();
      console.log("서버 응답:", data);

      // 입력창 초기화
      setMessage("");
    } catch (error) {
      console.error("에러 발생:", error);
    }
  };

  const handlePay = () => {
    // 결제 페이지 경로에 맞춰 수정하세요 (예: "/payment")
    navigate("/payment");
  };

  return (
    <>
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
        <Header isLoggedIn={true} />
      </div>

      <div className="chat-page">
        <div className="product-section">
          {/* 전달받은 상품 정보 표시 (없으면 기본값) */}
          {product ? (
            <>
              <img
                className="product-image"
                src={product.image || "/images/sample-product.jpg"}
                alt={product.title || "상품 이미지"}
                onError={(e) => { e.currentTarget.src = "/images/sample-product.jpg"; }}
              />
              <div className="product-info">
                <h3>{product.title || "상품명"}</h3>
                <h3>{Number(product.price || 0).toLocaleString()} 포인트</h3>
              </div>
              <div className="product-description">
                <h3>{product.description || "상품설명"}</h3>
              </div>
            </>
          ) : (
            <>
              {/* 직접 /chat 진입 시 기본 표시 */}
              <img className="product-image" src="/images/sample-product.jpg" alt="상품 이미지" />
              <div className="product-info">
                <h3>상품명</h3>
                <h3>0 포인트</h3>
              </div>
              <div className="product-description">
                <h3>상품설명</h3>
              </div>
            </>
          )}

          <button className="payment-button" onClick={handlePay}>
            결제하기
          </button>
        </div>

        <div className="chat-section">
          <div className="chat-window">{/* 채팅 내용 */}</div>
          <div className="chat-input">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="메시지를 입력하세요."
            />
            <button className="send-button" onClick={handleSendMessage}>
              <ArrowUpCircle size={30} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Chat;

import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import '../../styles/market.css';

/** 상세 + 채팅 (Navbar 제외) */
export default function ListingDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const msgListRef = useRef(null);

  // 상세 로드
  const load = async () => {
    const r = await fetch(`http://localhost:5000/api/market/listings/${id}?t=${Date.now()}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (r.ok) setItem(await r.json());
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [id]);

  // 채팅방 열기 (구매자)
  const openRoom = async () => {
    const r = await fetch(`http://localhost:5000/api/market/listings/${id}/chat`, {
      method: "POST",
      credentials: "include",
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      alert(
        e.error === "seller_cannot_open_as_buyer"
          ? "판매자는 이 화면에서 방을 만들 수 없어요."
          : "채팅방 생성 실패"
      );
      return;
    }
    const room = await r.json();
    setRoomId(room.id);

    // 기존 메시지
    const h = await fetch(`/api/market/chats/${room.id}/messages`, {
      credentials: "include",
    });
    if (h.ok) setMessages(await h.json());
  };

  // 소켓 연결 + 수신
  useEffect(() => {
    if (!roomId) return;
    const socket = io("/market", {
      path: "/socket.io",
      transports: ["websocket"],
      withCredentials: true,
    });
    socket.emit("join", { room_id: roomId });

    const onMsg = (m) => {
      if (m.room_id === roomId) setMessages((prev) => [...prev, m]);
    };
    socket.on("chat_message", onMsg);

    return () => {
      socket.off("chat_message", onMsg);
      socket.emit("leave", { room_id: roomId });
      socket.close();
    };
  }, [roomId]);

  // 스크롤 하단 유지
  useEffect(() => {
    if (!msgListRef.current) return;
    msgListRef.current.scrollTop = msgListRef.current.scrollHeight;
  }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !roomId) return;
    const r = await fetch(`/api/market/chats/${roomId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text }),
    });
    if (r.ok) setText("");
  };

  if (!item) return <div className="page-wrap">로딩 중...</div>;

  return (
    <div className="page-wrap">
      <div className="mk-detail-top">
        <div className="mk-detail-left">
          <div className="bigimg">
            {item.images?.[0]?.url ? (
              <img src={item.images[0].url} alt="" />
            ) : (
              <div className="imgph large" />
            )}
          </div>
        </div>
        <div className="mk-detail-right">
          <h1>{item.title}</h1>
          <div className="price-big">
            ₩{fmt(item.unit_price)} <span>/ {item.unit_name}</span>
          </div>
          <ul className="mk-bullets">
            {item.weight_label && <li>무게: {item.weight_label}</li>}
            {item.condition_text && <li>상태: {item.condition_text}</li>}
            {item.harvest_label && <li>수확일: {item.harvest_label}</li>}
            <li>
              최소주문 {item.min_order_qty} · 재고 {item.available_qty}
            </li>
          </ul>
          <p className="desc">{item.description}</p>

          <div className="row gap">
            <button
              className="btn btn-primary"
              onClick={openRoom}
              disabled={!!roomId}
            >
              채팅 시작
            </button>
            <Link className="btn" to="/market">
              목록으로
            </Link>
          </div>
        </div>
      </div>

      {/* 채팅 UI */}
      <div className="chatbox">
        <div className="chat-head">
          채팅 {roomId ? `#${roomId}` : "(버튼을 눌러 시작)"}
        </div>
        <div className="messages" ref={msgListRef}>
          {messages.map((m) => (
            <div
              key={m.id}
              className={`bubble ${
                m.sender_id === item.seller_id ? "seller" : "buyer"
              }`}
            >
              <div className="txt">{m.text}</div>
              <div className="ts">
                {new Date(m.created_at).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
        <form className="send" onSubmit={send}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="메시지 보내기"
            disabled={!roomId}
          />
          <button className="btn btn-primary" disabled={!roomId}>
            보내기
          </button>
        </form>
      </div>
    </div>
  );
}

function fmt(n) {
  if (n == null || isNaN(n)) return "-";
  return Number(n).toLocaleString();
}

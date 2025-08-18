import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import '../../styles/market.css';

export default function MarketList(){
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [logged, setLogged] = useState(false);

  useEffect(()=> {
    // 로그인 여부 확인 (세션 쿠키 필요)
    fetch(`http://localhost:5000/api/check`, { credentials:'include' })
      .then(r => r.ok ? r.json() : { loggedIn:false })
      .then(d => setLogged(!!d.loggedIn))
      .catch(()=>{});
    load(1);
    // eslint-disable-next-line
  }, []);

  const load = async (pg = 1) => {
    const params = new URLSearchParams({ q, category, sort, page: String(pg), size: "24" });
    const r = await fetch(`http://localhost:5000/api/market/listings?${params.toString()}`, {
      credentials:'include', cache:'no-store'
    });
    if (!r.ok) return;
    const d = await r.json();
    setItems(d.items);
    setPage(d.page);
    setPages(d.pages);
  };

  return (
    <div className="page-wrap">
      <div className="mk-toolbar">
        <div className="mk-group">
          {logged ? (
            <Link to="/market/new" className="btn btn-dark">+ 글쓰기</Link>
          ) : (
            <button
              className="btn btn-dark"
              onClick={() => alert("로그인 후 이용해주세요.")}
              type="button"
            >
              + 글쓰기
            </button>
          )}
          <Link to="/mypage" className="btn">MY PAGE</Link>
        </div>

        <form className="mk-searchbar" onSubmit={(e)=>{e.preventDefault(); load(1);}}>
          <input
            className="mk-input"
            placeholder="검색 (상품명/설명/품종)"
            value={q}
            onChange={e=>setQ(e.target.value)}
          />
          <select className="mk-select" value={category} onChange={e=>setCategory(e.target.value)}>
            <option value="">전체</option>
            <option value="fruit">과일</option>
            <option value="veg">채소</option>
            <option value="grain">곡물</option>
          </select>
          <select className="mk-select" value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="recent">최신순</option>
            <option value="price_asc">가격↑</option>
            <option value="price_desc">가격↓</option>
          </select>
          <button className="btn btn-dark" type="submit">검색</button>
        </form>
      </div>

      <div className="mk-grid">
        {items.map(it => <Card key={it.id} item={it} />)}
      </div>

      <div className="mk-pager">
        <button className="btn" disabled={page<=1} onClick={()=>load(page-1)}>이전</button>
        <span>{page} / {pages}</span>
        <button className="btn" disabled={page>=pages} onClick={()=>load(page+1)}>다음</button>
      </div>
    </div>
  );
}

function Card({ item }){
  return (
    <div className="mk-card">
      <Link to={`/market/${item.id}`} className="mk-thumb">
        {item.thumbnail ? <img src={item.thumbnail} alt="thumb" loading="lazy" /> : <div className="imgph" />}
      </Link>
      <div className="mk-card-body">
        <div className="mk-card-head">
          <div className="mk-title">{item.title}</div>
          <div className="mk-price">₩{fmt(item.unit_price)} <span className="unit">/ {item.unit_name}</span></div>
        </div>
        <ul className="mk-bullets">
          {item.weight_label && <li>무게: {item.weight_label}</li>}
          {item.condition_text && <li>상태: {item.condition_text}</li>}
          {item.harvest_label && <li>수확일: {item.harvest_label}</li>}
        </ul>
        <Link className="btn btn-primary full" to={`/market/${item.id}`}>채팅 보내기</Link>
      </div>
    </div>
  );
}

function fmt(n){ return (n==null||isNaN(n)) ? "-" : Number(n).toLocaleString(); }

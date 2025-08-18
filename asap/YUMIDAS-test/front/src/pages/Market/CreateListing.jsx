import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import '../../styles/market.css';

export default function CreateListing() {
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("kg");
  const [available, setAvailable] = useState("1");
  const [minQty, setMinQty] = useState("1");
  const [desc, setDesc] = useState("");
  const [weightLabel, setWeightLabel] = useState("");
  const [conditionText, setConditionText] = useState("");
  const [harvestLabel, setHarvestLabel] = useState("");
  const [files, setFiles] = useState([]);

  const previews = useMemo(
    () => files.map((f) => URL.createObjectURL(f)),
    [files]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!title || !price) return alert("상품명/가격은 필수입니다.");

    const payload = {
      title,
      unit_price: Number(price),
      unit_name: unit,
      available_qty: Number(available || 0),
      min_order_qty: Number(minQty || 1),
      description: desc,
      weight_label: weightLabel || undefined,
      condition_text: conditionText || undefined,
      harvest_label: harvestLabel || undefined,
    };

    const r1 = await fetch("http://localhost:5000/api/market/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!r1.ok) {
      const e = await r1.json().catch(() => ({}));
      return alert("등록 실패: " + (e.error || r1.status));
    }
    const { id } = await r1.json();

    if (files.length) {
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      const r2 = await fetch(`/api/market/listings/${id}/images`, {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      if (!r2.ok) console.warn("이미지 업로드 실패");
    }

    alert("등록 완료!");
    nav(`/market`);
  };

  return (
    <div className="page-wrap">
      <form className="mk-create" onSubmit={submit}>
        <div className="mk-upload">
          <div className="preview">
            {previews[0] ? (
              <img src={previews[0]} alt="preview" />
            ) : (
              <div className="imgph large" />
            )}
          </div>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
        </div>

        <div className="mk-formcol">
          <label>
            <span>상품명</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="상품명을 입력하세요."
            />
          </label>

          <label>
            <span>가격</span>
            <div className="row">
              <span className="won">₩</span>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="가격을 입력 해주세요"
              />
              <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option>kg</option>
                <option>box</option>
                <option>개</option>
              </select>
            </div>
          </label>

          <div className="row two">
            <label>
              <span>재고</span>
              <input
                value={available}
                onChange={(e) => setAvailable(e.target.value)}
              />
            </label>
            <label>
              <span>최소주문</span>
              <input value={minQty} onChange={(e) => setMinQty(e.target.value)} />
            </label>
          </div>

          <label>
            <span>무게 라벨</span>
            <input
              value={weightLabel}
              onChange={(e) => setWeightLabel(e.target.value)}
              placeholder="예: 300g (1~2인용)"
            />
          </label>
          <label>
            <span>상태 라벨</span>
            <input
              value={conditionText}
              onChange={(e) => setConditionText(e.target.value)}
              placeholder="예: 무농약, 아주 싱싱해요!"
            />
          </label>
          <label>
            <span>수확일 라벨</span>
            <input
              value={harvestLabel}
              onChange={(e) => setHarvestLabel(e.target.value)}
              placeholder="예: 오늘 아침"
            />
          </label>
        </div>

        <label className="full">
          <span>자세한 설명</span>
          <textarea
            rows={8}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </label>

        <div className="actions-row">
          <button className="btn btn-green" type="submit">
            판매하기
          </button>
          <Link className="btn" to="/market">
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}

import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useMemo } from 'react';
import Header from '../../components/webpage/Header';
import Pagination from '../../components/webpage/Pagination';
import Button from '../../components/webpage/Button';
import ArrowUpCircle from '../../components/webpage/ArrowUpCircle';
import styles from './Market.module.css';

const ITEMS_PER_PAGE = 9;

const Market = ({ isLoggedIn, onLogin, onLogout }) => {
  const navigate = useNavigate();

  const handleChatClick = (p) => {
  const payload = {
    id: p?.id,
    title: p?.title || p?.product_title || "상품명",
    price: p?.price ?? 0,
    image: p?.image || p?.images?.[0] || "/images/sample-product.jpg",
    description: p?.description || "",
  };
  navigate("/chat", { state: { product: payload } });
};
  const handleWriteClick = () => navigate('/Sellingpost');
  const handleProductClick = (id) => navigate(`/detail/${id}`);

  const [productList, setProductList] = useState([]);
  const [likedProducts, setLikedProducts] = useState([]); // wishlist 동기화

  const [currentPage, setCurrentPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');

  const loggedIn = useMemo(
    () => (typeof isLoggedIn === 'boolean' ? isLoggedIn : localStorage.getItem('auth') === '1'),
    [isLoggedIn]
  );

  const syncLikedFromWishlist = () => {
    const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    setLikedProducts(wishlist.map((w) => w.id));
  };

  const handleWishClick = (product) => {
    if (!loggedIn) {
      alert('로그인이 필요한 서비스입니다.');
      navigate('/login');
      return;
    }

    let wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    const isWished = wishlist.some((item) => item.id === product.id);

    if (isWished) {
      // 삭제
      wishlist = wishlist.filter((item) => item.id !== product.id);
      setLikedProducts(likedProducts.filter((id) => id !== product.id));
    } else {
      // 추가
      const wishItem = {
        id: product.id,
        title: product.title || product.product_title || '상품명',
        price: product.price,
        image: product.images?.[0] || '/images/sample-product.jpg',
        sellerNickname: product.seller?.nickname || ''
      };
      wishlist.push(wishItem);
      setLikedProducts([...likedProducts, product.id]);
    }
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
  };

  useEffect(() => {
    const getProducts = async () => {
      /*
      try {
        const res = await fetch('http://localhost:5000/api/market'); // API 수정
        const data = await res.json();
        if (!res.ok) console.log('상품 api 불러오기 실패');
        setProductList(data);
      } catch (error) {
        console.log(error);
      }
      */

     // 더미데이터(로컬스토리지) 저장 로직 — 서버 연동 전용으로 전환하면 비활성화
      const selling = JSON.parse(localStorage.getItem('sellingProducts') || '[]');
      const normalized = selling.map((p) => ({
        id: p.id,
        title: p.title,
        product_title: p.product_title,
        price: p.price,
        images: p.images > 0 ? ['/images/sample-product.jpg'] : [],
        description: p.description,
        isNew: !!p.isNew,
        seller: { nickname: p.sellerNickname || '닉네임' },
        status: p.status || '판매중',
      }));

      setProductList(normalized);
    };

    getProducts();

    const onStorage = (e) => {
      if (e.key === 'sellingProducts') {
        const selling = JSON.parse(localStorage.getItem('sellingProducts') || '[]');
        const normalized = selling.map((p) => ({
          id: p.id,
          title: p.title,
          product_title: p.product_title,
          price: p.price,
          images: p.images > 0 ? ['/images/sample-product.jpg'] : [],
          description: p.description,
          isNew: !!p.isNew,
          seller: { nickname: p.sellerNickname || '닉네임' },
          status: p.status || '판매중',
        }));
        setProductList(normalized);
      }
      if (e.key === 'wishlist') {
        syncLikedFromWishlist();
      }
      if (e.key === 'auth') {
        syncLikedFromWishlist();
      }
    };
    window.addEventListener('storage', onStorage);

    syncLikedFromWishlist();

    return () => window.removeEventListener('storage', onStorage);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = normalizedQuery
    ? productList.filter((p) => {
        const name = String(p.title ?? p.product_title ?? '').toLowerCase();
        return name.includes(normalizedQuery);
      })
    : productList;

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [normalizedQuery]);

  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const visibleProducts = filteredProducts.slice(start, end);

  const handleSendMessage = () => {
    setCurrentPage(1);
  };

  return (
    <>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
        <Header isLoggedIn={loggedIn} onLogout={onLogout} />
      </div>

      <div className={styles.pageWrapper}>
        <main className={styles.mainContent}>
          <div className={styles.leftButtons}>
            <button className={styles.topButton} onClick={handleWriteClick}>+ 글쓰기</button>
            <button className={`${styles.topButton} ${styles.active}`}>채팅</button>
            <div className={styles.searchContainer}>
              <input
                className={styles.searchInput}
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendMessage();
                }}
              />
              <button className={styles.sendButton} onClick={handleSendMessage}>
                <ArrowUpCircle size={32} />
              </button>
            </div>
          </div>

          <div className={styles.productCardsParent}>
            {visibleProducts.length > 0 ? (
              visibleProducts.map((product) => (
                <div
                  className={styles.productCards}
                  key={product.id}
                  onClick={() => handleProductClick(product.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* 찜 버튼 */}
                  <div className="product-actions" onClick={(e) => e.stopPropagation()}>
                    <button 
                      className={`wish-btn ${likedProducts.includes(product.id) ? 'wished' : ''}`}
                      onClick={() => handleWishClick(product)}
                      title={!loggedIn ? "로그인이 필요한 서비스입니다." : ""}
                    >
                      {likedProducts.includes(product.id) ? (
                        <>❤️ 상품 찜하기</>
                      ) : (
                        <>♡ 상품 찜하기</>
                      )}
                    </button>
                  </div>

                  <div className={styles.productDetails}>
                    <div className={styles.image20Parent}>
                      <img
                        className={styles.image20}
                        src={product.images?.[0] || '/images/sample-product.jpg'}
                        alt={product.title || product.product_title || '상품 이미지'}
                        onError={(e) => { e.currentTarget.src = '/images/sample-product.jpg'; }}
                      />
                      <div className={styles.parent}>
                        <h3 className={styles.h3}>
                          {product.title || product.product_title || '상품명'}
                        </h3>
                        <h3 className={styles.h3}>
                          {Number(product.price).toLocaleString()} 포인트
                        </h3>
                      </div>
                    </div>

                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleChatClick(product);
                      }}
                      size="Medium"
                      state="Default"
                      variant="Primary"
                      label="채팅 보내기"
                      buttonHeight="40px"
                      buttonWidth="100%"
                      buttonBorder="1px solid #2c2c2c"
                      buttonFontSize="16px"
                      buttonFontWeight="600"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '50px', color: '#666' }}>
                {normalizedQuery ? '검색 결과가 없습니다.' : '등록된 상품이 없습니다.'}
              </div>
            )}
          </div>
        </main>

        <div className={styles.paginationWrapper}>
          <Pagination
            size="16"
            size1="16"
            currentPage={currentPage}
            totalPages={totalPages}
            onChange={setCurrentPage}
          />
        </div>
      </div>
    </>
  );
};

export default Market;

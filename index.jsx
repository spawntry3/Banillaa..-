import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const products = [
    { id: 1, name: 'Слоёное тесто', price: 6.5, image: './assets/puff-pastry.jpg', category: 'pastry' },
    { id: 2, name: 'Классическое тесто для пиццы', price: 4.0, image: './assets/classic-pizza.jpeg', category: 'pizza' },
    { id: 3, name: 'Тесто для бриоши', price: 7.0, image: './assets/brioche-dough.jpg', category: 'brioche' }
  ];

  useEffect(() => {
    // Load user and cart from localStorage
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const savedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (user) setCurrentUser(user);
    if (savedCart) setCart(savedCart);
  }, []);

  useEffect(() => {
    // Save cart to localStorage whenever it changes
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const handleLogin = (email, password) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('currentUser', JSON.stringify(user));
      setShowLogin(false);
      return true;
    }
    return false;
  };

  const handleRegister = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.email === email)) {
      return false;
    }
    
    const newUser = {
      id: Date.now(),
      name,
      email,
      password,
      avatar: './assets/default-avatar.png'
    };
    
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    setCurrentUser(newUser);
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    setShowRegister(false);
    return true;
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  const addToCart = (productId) => {
    if (!currentUser) {
      setShowLogin(true);
      return;
    }
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
      setCart(cart.map(item => 
        item.id === productId 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
    } else {
      setCart([...cart, { id: productId, quantity: 1 }]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setShowCart(false);
    setShowCheckout(true);
  };

  const completeOrder = () => {
    setCart([]);
    setShowCheckout(false);
    alert('Заказ успешно оформлен!');
  };

  const filteredProducts = products.filter(product => {
    const matchesCategory = activeFilter === 'all' || product.category === activeFilter;
    const matchesQuery = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="App">
      <Header 
        currentUser={currentUser}
        onLoginClick={() => setShowLogin(true)}
        onLogoutClick={handleLogout}
        cartCount={cart.length}
        onCartClick={() => currentUser ? setShowCart(true) : setShowLogin(true)}
      />
      
      <Hero onOrderClick={() => currentUser ? setShowCart(true) : setShowLogin(true)} />
      
      <ProductFilters 
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      
      <ProductGrid 
        products={filteredProducts}
        onAddToCart={addToCart}
      />
      
      {showLogin && (
        <LoginModal 
          onClose={() => setShowLogin(false)}
          onLogin={handleLogin}
          onShowRegister={() => {
            setShowLogin(false);
            setShowRegister(true);
          }}
        />
      )}
      
      {showRegister && (
        <RegisterModal 
          onClose={() => setShowRegister(false)}
          onRegister={handleRegister}
          onShowLogin={() => {
            setShowRegister(false);
            setShowLogin(true);
          }}
        />
      )}
      
      {showCart && (
        <CartModal 
          cart={cart}
          products={products}
          onClose={() => setShowCart(false)}
          onRemoveItem={removeFromCart}
          onCheckout={handleCheckout}
        />
      )}
      
      {showCheckout && (
        <CheckoutModal 
          onClose={() => setShowCheckout(false)}
          onSubmit={completeOrder}
        />
      )}
    </div>
  );
}

// Компоненты
function Header({ currentUser, onLoginClick, onLogoutClick, cartCount, onCartClick }) {
  return (
    <header className="header">
      <div className="container">
        <div className="logo">DoughDelight</div>
        <nav className="nav">
          {currentUser ? (
            <div className="user-info">
              <img src={currentUser.avatar} alt={currentUser.name} className="user-avatar" />
              <span className="user-name">{currentUser.name}</span>
              <button onClick={onLogoutClick} className="btn-logout">Выйти</button>
            </div>
          ) : (
            <button onClick={onLoginClick} className="btn-login">Войти</button>
          )}
          <div className="cart-icon" onClick={onCartClick}>
            <span>🛒</span>
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </div>
        </nav>
      </div>
    </header>
  );
}

function Hero({ onOrderClick }) {
  return (
    <section className="hero">
      <div className="container">
        <h1>Свежее тесто для вашей выпечки</h1>
        <p>Высококачественное тесто для пиццы, пирогов и десертов</p>
        <button onClick={onOrderClick} className="btn-primary">Заказать сейчас</button>
      </div>
    </section>
  );
}

function ProductFilters({ activeFilter, onFilterChange, searchQuery, onSearchChange }) {
  return (
    <section className="filters">
      <div className="container">
        <div className="filter-buttons">
          <button 
            className={activeFilter === 'all' ? 'filter-btn active' : 'filter-btn'} 
            onClick={() => onFilterChange('all')}
          >
            Все
          </button>
          <button 
            className={activeFilter === 'pastry' ? 'filter-btn active' : 'filter-btn'} 
            onClick={() => onFilterChange('pastry')}
          >
            Тесто для выпечки
          </button>
          <button 
            className={activeFilter === 'pizza' ? 'filter-btn active' : 'filter-btn'} 
            onClick={() => onFilterChange('pizza')}
          >
            Тесто для пиццы
          </button>
          <button 
            className={activeFilter === 'brioche' ? 'filter-btn active' : 'filter-btn'} 
            onClick={() => onFilterChange('brioche')}
          >
            Тесто для бриоши
          </button>
        </div>
        <input 
          type="text" 
          placeholder="Поиск продуктов..." 
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="search-input"
        />
      </div>
    </section>
  );
}

function ProductGrid({ products, onAddToCart }) {
  return (
    <section className="products">
      <div className="container">
        <div className="product-grid">
          {products.map(product => (
            <div key={product.id} className="product-item">
              <img src={product.image} alt={product.name} />
              <h3>{product.name}</h3>
              <p>{product.price} руб.</p>
              <button onClick={() => onAddToCart(product.id)} className="add-to-cart">
                В корзину
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LoginModal({ onClose, onLogin, onShowRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onLogin(email, password)) {
      setEmail('');
      setPassword('');
      setError('');
    } else {
      setError('Неверный email или пароль');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Вход</h2>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit}>
          <input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required 
          />
          <input 
            type="password" 
            placeholder="Пароль" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required 
          />
          <button type="submit" className="btn-primary">Войти</button>
        </form>
        <p>
          Нет аккаунта?{' '}
          <button onClick={onShowRegister} className="btn-link">Зарегистрироваться</button>
        </p>
      </div>
    </div>
  );
}

function RegisterModal({ onClose, onRegister, onShowLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onRegister(name, email, password)) {
      setName('');
      setEmail('');
      setPassword('');
      setError('');
    } else {
      setError('Пользователь с таким email уже существует');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Регистрация</h2>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit}>
          <input 
            type="text" 
            placeholder="Имя" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            required 
          />
          <input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required 
          />
          <input 
            type="password" 
            placeholder="Пароль" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required 
          />
          <button type="submit" className="btn-primary">Зарегистрироваться</button>
        </form>
        <p>
          Уже есть аккаунт?{' '}
          <button onClick={onShowLogin} className="btn-link">Войти</button>
        </p>
      </div>
    </div>
  );
}

function CartModal({ cart, products, onClose, onRemoveItem, onCheckout }) {
  const total = cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  return (
    <div className="modal-overlay">
      <div className="modal cart-modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Корзина</h2>
        <div className="cart-items">
          {cart.length === 0 ? (
            <p>Корзина пуста</p>
          ) : (
            cart.map(item => {
              const product = products.find(p => p.id === item.id);
              if (!product) return null;
              
              return (
                <div key={item.id} className="cart-item">
                  <img src={product.image} alt={product.name} />
                  <div className="cart-item-info">
                    <h4>{product.name}</h4>
                    <p>{product.price} руб. x {item.quantity}</p>
                  </div>
                  <button onClick={() => onRemoveItem(item.id)} className="remove-item">×</button>
                </div>
              );
            })
          )}
        </div>
        <div className="cart-total">
          <strong>Итого: {total.toFixed(2)} руб.</strong>
        </div>
        {cart.length > 0 && (
          <button onClick={onCheckout} className="btn-primary">Оформить заказ</button>
        )}
      </div>
    </div>
  );
}

function CheckoutModal({ onClose, onSubmit }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Оформление заказа</h2>
        <form onSubmit={handleSubmit}>
          <input type="text" placeholder="Имя" required />
          <input type="tel" placeholder="Телефон" required />
          <input type="email" placeholder="Email" required />
          <textarea placeholder="Адрес доставки" required></textarea>
          <button type="submit" className="btn-primary">Подтвердить заказ</button>
        </form>
      </div>
    </div>
  );
}

export default App;
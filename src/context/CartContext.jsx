import { createContext, useContext, useState, useEffect } from 'react';
import { getDiscountedPrice } from '../data/catalog';
import { useCatalog } from './CatalogContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('pretty_threads_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { PRODUCTS, live } = useCatalog();

  // When live prices arrive, refresh the saved bag so it never shows an old price.
  useEffect(() => {
    if (!live) return;
    const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
    setItems((prev) => prev.map((i) => (byId.has(i.product.id) ? { ...i, product: byId.get(i.product.id) } : i)));
  }, [PRODUCTS, live]);

  useEffect(() => {
    try {
      localStorage.setItem('pretty_threads_cart', JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (product, size, color, quantity = 1) => {
    const selectedSize = size || product.sizes?.[0] || 'M';
    const selectedColor = color || product.colors?.[0] || 'Default';
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.product.id === product.id &&
          i.size === selectedSize &&
          i.color === selectedColor
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { product, size: selectedSize, color: selectedColor, quantity }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId, size, color, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (
            item.product.id === productId &&
            item.size === size &&
            item.color === color
          ) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId, size, color) => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.size === size &&
            item.color === color
          )
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + getDiscountedPrice(item.product) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}


import { ShoppingBag, X, Trash2, ArrowRight } from "lucide-react";
import type { CartItem } from "../types";
import "./Cart.css";

type CartProps = {
  cart: CartItem[];
  total: number;
  onRemove: (index: number) => void;
  onCheckout: () => void;
  onClose: () => void;
};

export default function Cart({
  cart,
  total,
  onRemove,
  onCheckout,
  onClose,
}: CartProps) {
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="cart-drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-heading">
          <div>
            <p className="cart-eyebrow">RAZZI SHOP</p>
            <h2>MON PANIER ({cart.length})</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
          >
            <X size={21} />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <ShoppingBag size={42} />
            <h3>YOUR CART IS EMPTY</h3>
            <p>Looks like you haven't added anything yet.</p>

            <button
              type="button"
              className="primary-button"
              onClick={onClose}
            >
              CONTINUE SHOPPING <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item, index) => {
                const quantity = item.quantity || 1;
                const extras =
                  (item.nameNumberPrice || 0) +
                  (item.patchPrice || 0);

                const unitPrice = item.price + extras;
                const itemTotal = unitPrice * quantity;

                return (
                  <div
                    className="cart-item"
                    key={`${item.id}-${index}`}
                  >
                    <div className="cart-product-image">
                      <img
                        src={item.image}
                        alt={item.name}
                      />
                    </div>

                    <div className="cart-item-details">
                      <p className="cart-team">{item.team}</p>
                      <strong>{item.name}</strong>

                      <p>Size: {item.size}</p>
                      <p>Quantity: {quantity}</p>

                      {item.nameNumber && (
                        <>
                          <p>
                            Name: {item.playerName || "Not entered"}
                          </p>
                          <p>
                            Number: {item.playerNumber || "Not entered"}
                          </p>
                          <p>
                            Name & Number: +{item.nameNumberPrice} DH
                          </p>
                        </>
                      )}

                      {item.patch && (
                        <p>Patch: +{item.patchPrice} DH</p>
                      )}

                      <p>
                        Unit price: {unitPrice.toLocaleString("fr-FR")} DH
                      </p>

                      <b>
                        {itemTotal.toLocaleString("fr-FR")} DH
                      </b>

                      <button
                        type="button"
                        className="remove-cart-item"
                        onClick={() => onRemove(index)}
                      >
                        <Trash2 size={13} /> REMOVE
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="cart-footer">
              <div className="cart-total">
                <span>TOTAL</span>
                <strong>{total.toLocaleString("fr-FR")} DH</strong>
              </div>

              <button
                type="button"
                className="primary-button checkout-button"
                onClick={onCheckout}
              >
                COMMANDER <ArrowRight size={16} />
              </button>

              <p className="checkout-note">
                Paiement à la livraison · Livraison partout au Maroc
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

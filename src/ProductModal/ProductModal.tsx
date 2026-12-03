
import { useEffect, useMemo, useState } from "react";
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Check,
  Truck,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Product, CartItem } from "../types";
import { supabase } from "../supabase";
import "./ProductModal.css";

type ProductModalProps = {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
};

type ProductWithCategory = Product & {
  category?: string;
};

const defaultClothingSizes = ["S", "M", "L", "XL", "XXL"];

export default function ProductModal({
  product,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const productCategory = (
    (product as ProductWithCategory).category || ""
  )
    .toUpperCase()
    .trim();

  const isSneaker = productCategory === "SNEAKERS";

  const isJersey =
    productCategory === "CLUBS" ||
    productCategory === "NATIONAL TEAMS" ||
    productCategory === "BASKETBALL" ||
    productCategory === "";

  const galleryImages = useMemo(() => {
    const allImages = [product.image, ...(product.images || [])];

    return Array.from(
      new Set(
        allImages.filter(
          (image) => typeof image === "string" && image.trim()
        )
      )
    );
  }, [product.image, product.images]);

  const sizes = useMemo(() => {
    if (product.sizes?.length) {
      return product.sizes;
    }

    const stockSizes = Object.keys(product.stock || {});

    if (stockSizes.length) {
      return stockSizes;
    }

    if (isJersey) {
      return defaultClothingSizes;
    }

    return [];
  }, [product.sizes, product.stock, isJersey]);

  const hasSizeSelection = sizes.length > 0;
  const availableSizes = hasSizeSelection ? sizes : ["ONE SIZE"];

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(
    availableSizes[0] || "ONE SIZE"
  );

  const [playerName, setPlayerName] = useState("");
  const [playerNumber, setPlayerNumber] = useState("");

  const [nameNumber, setNameNumber] = useState(false);
  const [patch, setPatch] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [nameNumberPrice, setNameNumberPrice] = useState(30);
  const [patchPrice, setPatchPrice] = useState(10);

  const nameNumberEnabled =
    isJersey && product.name_number_enabled !== false;

  const patchEnabled =
    isJersey && product.patch_enabled !== false;

  const stockValue = product.stock?.[selectedSize];

  const stockTracked =
    typeof stockValue === "number" &&
    Number.isFinite(stockValue);

  const availableStock = stockTracked
    ? Math.max(0, stockValue)
    : Infinity;

  const outOfStock = availableStock <= 0;

  const optionsTotal =
    (nameNumber && nameNumberEnabled ? nameNumberPrice : 0) +
    (patch && patchEnabled ? patchPrice : 0);

  const totalPrice = (product.price + optionsTotal) * quantity;

  const formatPrice = (price: number) =>
    price.toLocaleString("fr-FR");

  useEffect(() => {
    setActiveImage(0);
    setSelectedSize(availableSizes[0] || "ONE SIZE");
    setPlayerName("");
    setPlayerNumber("");
    setNameNumber(false);
    setPatch(false);
    setQuantity(1);
  }, [product.id, availableSizes]);

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from("shop_settings")
          .select("name_number_price, patch_price")
          .eq("id", 1)
          .maybeSingle();

        if (cancelled) return;

        if (!error && data) {
          setNameNumberPrice(
            Number(data.name_number_price ?? 30)
          );

          setPatchPrice(
            Number(data.patch_price ?? 10)
          );
        }
      } catch (error) {
        console.error("Could not load product settings:", error);
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setQuantity(1);
  }, [selectedSize]);

  useEffect(() => {
    if (stockTracked && quantity > availableStock) {
      setQuantity(Math.max(1, availableStock));
    }
  }, [selectedSize, availableStock, stockTracked, quantity]);

  const showPreviousImage = () => {
    setActiveImage((current) =>
      current === 0
        ? galleryImages.length - 1
        : current - 1
    );
  };

  const showNextImage = () => {
    setActiveImage((current) =>
      current === galleryImages.length - 1
        ? 0
        : current + 1
    );
  };

  const handleAddToCart = () => {
    if (outOfStock) return;

    if (stockTracked && quantity > availableStock) {
      return;
    }

    if (
      nameNumber &&
      nameNumberEnabled &&
      (!playerName.trim() || !playerNumber.trim())
    ) {
      return;
    }

    const newItem: CartItem = {
      ...product,
      size: selectedSize,
      playerName:
        nameNumber && nameNumberEnabled
          ? playerName.trim()
          : "",
      playerNumber:
        nameNumber && nameNumberEnabled
          ? playerNumber.trim()
          : "",
      nameNumber: nameNumber && nameNumberEnabled,
      patch: patch && patchEnabled,
      nameNumberPrice:
        nameNumber && nameNumberEnabled
          ? nameNumberPrice
          : 0,
      patchPrice:
        patch && patchEnabled
          ? patchPrice
          : 0,
      quantity,
    };

    onAddToCart(newItem);
    onClose();
  };

  const increaseQuantity = () => {
    setQuantity((current) => {
      const next = current + 1;

      if (stockTracked && next > availableStock) {
        return current;
      }

      return next;
    });
  };

  return (
    <div
      className="product-modal-overlay"
      onClick={onClose}
    >
      <div
        className="product-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="product-modal-close"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={21} />
        </button>

        {/* PRODUCT GALLERY */}

        <div className="product-modal-gallery">
          <div className="product-modal-image">
            <img
              src={galleryImages[activeImage] || product.image}
              alt={`${product.name} - image ${activeImage + 1}`}
            />

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-left"
                  onClick={showPreviousImage}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={22} />
                </button>

                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-right"
                  onClick={showNextImage}
                  aria-label="Next image"
                >
                  <ChevronRight size={22} />
                </button>

                <span className="gallery-counter">
                  {activeImage + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="product-gallery-thumbnails">
              {galleryImages.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={`gallery-thumbnail ${
                    activeImage === index ? "active" : ""
                  }`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={activeImage === index}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}

          {galleryImages.length > 1 && (
            <p className="gallery-hint">
              SELECT AN IMAGE TO VIEW
            </p>
          )}
        </div>

        {/* PRODUCT DETAILS */}

        <div className="product-modal-content">
          <div className="product-modal-heading">
            <div>
              <p className="product-modal-team">
                {product.team}
              </p>

              <h2>{product.name}</h2>
            </div>

            {isJersey && (
              <span className="product-season">
                2025 / 26
              </span>
            )}
          </div>

          <div className="product-modal-price">
            <strong>
              {formatPrice(product.price)} DH
            </strong>

            {product.oldPrice > product.price && (
              <>
                <del>
                  {formatPrice(product.oldPrice)} DH
                </del>

                <span className="product-discount">
                  PROMO
                </span>
              </>
            )}
          </div>

          <div className="product-modal-divider" />

          {/* SIZE SELECTION */}

          {hasSizeSelection && (
            <div className="product-modal-field">
              <div className="product-modal-label">
                <label>
                  {isSneaker ? "SELECT SHOE SIZE" : "SELECT SIZE"}
                </label>

                <span>
                  {isSneaker
                    ? "Choose your shoe size"
                    : "Choose your fit"}
                </span>
              </div>

              <div className="product-size-options">
                {sizes.map((size) => {
                  const sizeStock = product.stock?.[size];

                  const sizeOutOfStock =
                    typeof sizeStock === "number" &&
                    sizeStock <= 0;

                  return (
                    <button
                      type="button"
                      key={size}
                      className={[
                        selectedSize === size ? "active" : "",
                        sizeOutOfStock ? "out-of-stock" : "",
                      ].join(" ")}
                      disabled={sizeOutOfStock}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}

                      {selectedSize === size && (
                        <Check
                          className="size-check"
                          size={12}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STOCK INFORMATION */}

          {stockTracked && (
            <div className="product-modal-stock">
              {outOfStock ? (
                <span>OUT OF STOCK</span>
              ) : availableStock <= 5 ? (
                <span>
                  ONLY {availableStock} LEFT IN STOCK
                </span>
              ) : (
                <span>IN STOCK</span>
              )}
            </div>
          )}

          {/* NAME & NUMBER */}

          {nameNumberEnabled && (
            <div className="product-modal-field">
              <div className="product-modal-label">
                <label>NAME & NUMBER</label>

                <span>
                  +{formatPrice(nameNumberPrice)} DH
                </span>
              </div>

              <p className="product-option-description">
                Personalise your jersey with your name and favourite number.
              </p>

              <div className="product-choice-options">
                <button
                  type="button"
                  className={!nameNumber ? "active" : ""}
                  onClick={() => setNameNumber(false)}
                >
                  <span className="choice-radio" />
                  <span>No thanks</span>
                  <strong>FREE</strong>
                </button>

                <button
                  type="button"
                  className={nameNumber ? "active" : ""}
                  onClick={() => setNameNumber(true)}
                >
                  <span className="choice-radio" />
                  <span>Add personalisation</span>
                  <strong>
                    +{formatPrice(nameNumberPrice)} DH
                  </strong>
                </button>
              </div>

              {nameNumber && (
                <div className="personalization-inputs">
                  <input
                    type="text"
                    placeholder="YOUR NAME"
                    maxLength={15}
                    value={playerName}
                    onChange={(event) =>
                      setPlayerName(event.target.value)
                    }
                  />

                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="NUMBER (0–99)"
                    maxLength={2}
                    value={playerNumber}
                    onChange={(event) =>
                      setPlayerNumber(
                        event.target.value.replace(/\D/g, "")
                      )
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* PATCH */}

          {patchEnabled && (
            <div className="product-modal-field">
              <div className="product-modal-label">
                <label>OFFICIAL PATCH</label>

                <span>
                  +{formatPrice(patchPrice)} DH
                </span>
              </div>

              <p className="product-option-description">
                Complete your jersey with an extra patch.
              </p>

              <div className="product-choice-options">
                <button
                  type="button"
                  className={!patch ? "active" : ""}
                  onClick={() => setPatch(false)}
                >
                  <span className="choice-radio" />
                  <span>No patch</span>
                  <strong>FREE</strong>
                </button>

                <button
                  type="button"
                  className={patch ? "active" : ""}
                  onClick={() => setPatch(true)}
                >
                  <span className="choice-radio" />
                  <span>Add patch</span>
                  <strong>
                    +{formatPrice(patchPrice)} DH
                  </strong>
                </button>
              </div>
            </div>
          )}

          {/* QUANTITY */}

          <div className="product-modal-field quantity-field">
            <div className="product-modal-label">
              <label>QUANTITY</label>
              <span>Choose quantity</span>
            </div>

            <div className="quantity-control">
              <button
                type="button"
                onClick={() =>
                  setQuantity((current) =>
                    Math.max(1, current - 1)
                  )
                }
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={16} />
              </button>

              <strong>{quantity}</strong>

              <button
                type="button"
                onClick={increaseQuantity}
                disabled={
                  outOfStock ||
                  (stockTracked && quantity >= availableStock)
                }
                aria-label="Increase quantity"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* PRICE SUMMARY */}

          <div className="product-price-summary">
            <div>
              <span>Product price</span>

              <strong>
                {formatPrice(product.price * quantity)} DH
              </strong>
            </div>

            <div>
              <span>Customization</span>

              <strong>
                {formatPrice(optionsTotal * quantity)} DH
              </strong>
            </div>

            <div className="summary-total">
              <span>TOTAL</span>

              <strong>
                {formatPrice(totalPrice)} DH
              </strong>
            </div>
          </div>

          {/* ADD TO CART */}

          <button
            type="button"
            className="product-modal-add"
            onClick={handleAddToCart}
            disabled={
              outOfStock ||
              (stockTracked && quantity > availableStock) ||
              (
                nameNumber &&
                nameNumberEnabled &&
                (!playerName.trim() || !playerNumber.trim())
              )
            }
          >
            <ShoppingBag size={19} />

            <span>
              {outOfStock ? "OUT OF STOCK" : "ADD TO CART"}
            </span>

            <strong>
              {formatPrice(totalPrice)} DH
            </strong>
          </button>

          <div className="product-modal-trust">
            <div>
              <Truck size={16} />
              <span>Delivery across Morocco</span>
            </div>

            <div>
              <ShieldCheck size={16} />
              <span>Cash on delivery</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

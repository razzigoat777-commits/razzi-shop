
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Phone,
  User,
  Truck,
  ShieldCheck,
  X,
} from "lucide-react";
import type { CartItem } from "../types";
import { supabase } from "../supabase";
import "./Checkout.css";

type CheckoutProps = {
  cart: CartItem[];
  total: number;
  onBack: () => void;
  onClose: () => void;
};

function Checkout({ cart, total, onBack, onClose }: CheckoutProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const confirmOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (cart.length === 0 || submitting) return;

    setSubmitting(true);
    setError("");

    // Open the tab during the user's click to avoid popup blocking.
    const whatsappWindow = window.open("about:blank", "_blank");

    try {
      const orderItems = cart.map((item) => {
        const quantity = item.quantity || 1;

        const nameNumberExtra = item.nameNumber
          ? item.nameNumberPrice || 0
          : 0;

        const patchExtra = item.patch
          ? item.patchPrice || 0
          : 0;

        const unitPrice = item.price + nameNumberExtra + patchExtra;
        const itemTotal = unitPrice * quantity;

        return {
          product_id: item.id,
          product_name: item.name,
          team: item.team,
          image: item.image,
          size: item.size,
          quantity,
          unit_price: unitPrice,
          name_number: item.nameNumber,
          player_name: item.playerName || null,
          player_number: item.playerNumber || null,
          name_number_price: nameNumberExtra,
          patch: item.patch,
          patch_price: patchExtra,
          line_total: itemTotal,
        };
      });

      const { data, error: saveError } = await supabase.rpc(
        "create_shop_order",
        {
          p_customer_name: customerName.trim(),
          p_customer_phone: customerPhone.trim(),
          p_customer_city: customerCity.trim(),
          p_customer_address: customerAddress.trim(),
          // Kept for compatibility. Supabase calculates the trusted total.
          p_total: total,
          p_items: orderItems,
        }
      );

      if (saveError) throw saveError;

      const orderNumber =
        data && typeof data === "object" && "order_number" in data
          ? String(data.order_number)
          : "RAZZI SHOP";

      const serverTotal =
        data &&
        typeof data === "object" &&
        "total" in data &&
        Number.isFinite(Number(data.total))
          ? Number(data.total)
          : total;

      const orderDetails = cart
        .map((item, index) => {
          const quantity = item.quantity || 1;

          const nameNumberExtra = item.nameNumber
            ? item.nameNumberPrice || 0
            : 0;

          const patchExtra = item.patch
            ? item.patchPrice || 0
            : 0;

          const unitPrice = item.price + nameNumberExtra + patchExtra;
          const itemTotal = unitPrice * quantity;

          return `${index + 1}. ${item.team} - ${item.name}
Taille: ${item.size}
Quantité: ${quantity}
Name & Number: ${item.nameNumber ? "OUI" : "NON"}
Nom du joueur: ${item.playerName || "Sans nom"}
Numéro: ${item.playerNumber || "Sans numéro"}
Prix Name & Number: ${nameNumberExtra} DH
Patch: ${item.patch ? "OUI" : "NON"}
Prix Patch: ${patchExtra} DH
Prix unitaire avec options: ${unitPrice} DH
Total produit: ${itemTotal} DH`;
        })
        .join("\n\n");

      const message = `SALAM RAZZI SHOP! JE VEUX CONFIRMER MA COMMANDE:

NUMÉRO DE COMMANDE: ${orderNumber}

INFORMATIONS CLIENT:
Nom: ${customerName}
Téléphone: ${customerPhone}
Ville: ${customerCity}
Adresse: ${customerAddress}

MA COMMANDE:
${orderDetails}

TOTAL À PAYER: ${serverTotal.toLocaleString("fr-FR")} DH

Paiement: À LA LIVRAISON`;

      // Replace this with your real WhatsApp business number.
      const whatsappNumber = "212600000000";
      const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

      if (whatsappWindow) {
        whatsappWindow.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (saveError) {
      if (whatsappWindow) whatsappWindow.close();

      setError(
        saveError instanceof Error
          ? saveError.message
          : "Une erreur est survenue pendant l'enregistrement de votre commande."
      );

      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-backdrop">
      <div className="checkout-panel">
        <div className="checkout-heading">
          <button
            type="button"
            className="checkout-back"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeft size={18} /> RETOUR AU PANIER
          </button>

          <button
            type="button"
            className="checkout-close"
            onClick={onClose}
            aria-label="Fermer"
            disabled={submitting}
          >
            <X />
          </button>
        </div>

        <div className="checkout-title">
          <p className="eyebrow">RAZZI SHOP — FINAL STEP</p>
          <h2>
            FINALISER <span>VOTRE COMMANDE.</span>
          </h2>
          <p>
            Remplissez vos informations pour recevoir votre commande.
          </p>
        </div>

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={confirmOrder}>
            <h3>INFORMATIONS DE LIVRAISON</h3>

            <div className="checkout-field">
              <label>
                <User size={16} /> NOM COMPLET
              </label>
              <input
                type="text"
                placeholder="Votre nom complet"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                minLength={3}
                disabled={submitting}
              />
            </div>

            <div className="checkout-field">
              <label>
                <Phone size={16} /> NUMÉRO DE TÉLÉPHONE
              </label>
              <input
                type="tel"
                placeholder="06XXXXXXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                pattern="[0-9+ ]{9,15}"
                title="Entrez un numéro de téléphone valide"
                disabled={submitting}
              />
            </div>

            <div className="checkout-field">
              <label>
                <MapPin size={16} /> VILLE
              </label>
              <input
                type="text"
                placeholder="Votre ville"
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                required
                disabled={submitting}
              />
            </div>

            <div className="checkout-field">
              <label>
                <MapPin size={16} /> ADRESSE COMPLÈTE
              </label>
              <textarea
                placeholder="Quartier, rue, numéro de maison..."
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                required
                rows={4}
                disabled={submitting}
              />
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  padding: "12px",
                  marginBottom: "14px",
                  background: "#351316",
                  border: "1px solid #81343b",
                  color: "#ffb6bc",
                  fontSize: "13px",
                }}
              >
                {error}
              </div>
            )}

            <div className="payment-info">
              <ShieldCheck size={20} />
              <div>
                <strong>PAIEMENT À LA LIVRAISON</strong>
                <p>Les modalités seront confirmées sur WhatsApp.</p>
              </div>
            </div>

            <button
              type="submit"
              className="primary-button confirm-order"
              disabled={submitting || cart.length === 0}
            >
              {submitting
                ? "ENREGISTREMENT..."
                : "CONFIRM ORDER ON WHATSAPP"}
              <ChevronRight size={19} />
            </button>
          </form>

          <div className="checkout-summary">
            <h3>VOTRE COMMANDE</h3>

            {cart.map((item, index) => {
              const quantity = item.quantity || 1;

              const nameNumberExtra = item.nameNumber
                ? item.nameNumberPrice || 0
                : 0;

              const patchExtra = item.patch
                ? item.patchPrice || 0
                : 0;

              const unitPrice = item.price + nameNumberExtra + patchExtra;
              const itemTotal = unitPrice * quantity;

              return (
                <div
                  className="summary-item"
                  key={`${item.id}-${index}`}
                >
                  <img src={item.image} alt={item.team} />

                  <div>
                    <strong>{item.team}</strong>
                    <p>{item.name}</p>
                    <small>Taille: {item.size}</small>
                    <small>Quantité: {quantity}</small>

                    {item.nameNumber && (
                      <>
                        <small>
                          Name: {item.playerName || "Sans nom"}
                        </small>
                        <small>
                          Number: {item.playerNumber || "Sans numéro"}
                        </small>
                        <small>
                          Name & Number: +{nameNumberExtra} DH
                        </small>
                      </>
                    )}

                    {item.patch && (
                      <small>Patch: +{patchExtra} DH</small>
                    )}

                    <b>
                      {itemTotal.toLocaleString("fr-FR")} DH
                    </b>
                  </div>
                </div>
              );
            })}

            <div className="summary-total">
              <span>TOTAL À PAYER</span>
              <strong>
                {total.toLocaleString("fr-FR")} DH
              </strong>
            </div>

            <p className="summary-delivery">
              <Truck size={17} /> Livraison partout au Maroc
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;

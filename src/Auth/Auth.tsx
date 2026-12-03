
import { useState } from "react";
import { X, ShieldCheck } from "lucide-react";
import { supabase } from "../supabase";
import "./Auth.css";

type AuthProps = {
  onClose: () => void;
};

export default function Auth({ onClose }: AuthProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="auth-close" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="auth-logo">
          RAZZI<span>SHOP.</span>
        </div>

        <div className="auth-icon">
          <ShieldCheck size={30} />
        </div>

        <p className="auth-eyebrow">WELCOME TO RAZZI SHOP</p>
        <h2>YOUR ACCOUNT.</h2>
        <p className="auth-description">
          Connectez-vous pour accéder à votre compte et profiter
          de votre expérience shopping.
        </p>

        <button
          className="google-login"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
          />
          {loading ? "CONNEXION..." : "CONTINUER AVEC GOOGLE"}
        </button>

        {error && <p className="auth-error">{error}</p>}

        <div className="auth-divider">
          <span>RAZZI SHOP</span>
        </div>

        <p className="auth-footer">
          SECURE LOGIN — FOOTBALL CULTURE 🇲🇦
        </p>
      </div>
    </div>
  );
}


import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Save,
  Eye,
  EyeOff,
  RefreshCw,
  Globe,
  Layout,
  ShoppingBag,
  Trophy,
  Truck,
  Megaphone,
  MessageCircle,
  Palette,
  ImagePlus,
  Upload,
  Sun,
  Moon,
  Type,
  CheckCircle,
  Paintbrush,
} from "lucide-react";
import { supabase } from "../supabase";
import "./WebsiteControl.css";

type ContentSection = {
  visible: boolean;
  [key: string]: string | boolean;
};

type SectionId =
  | "hero"
  | "championships"
  | "benefits"
  | "products"
  | "offer"
  | "footer";

type BrandingSettings = {
  word1: string;
  word2: string;
  word1Color: string;
  word2Color: string;
  logoUrl: string;
  displayMode: "logo" | "name" | "both";
  defaultTheme: "dark" | "light";
  allowThemeSwitch: boolean;
  accentColor: string;
};

type WebsiteContent = {
  hero: ContentSection;
  championships: ContentSection;
  benefits: ContentSection;
  products: ContentSection;
  offer: ContentSection;
  footer: ContentSection;
  branding: BrandingSettings;
};

const defaultBranding: BrandingSettings = {
  word1: "RAZZI",
  word2: "SHOP.",
  word1Color: "#ffffff",
  word2Color: "#e32636",
  logoUrl: "",
  displayMode: "both",
  defaultTheme: "dark",
  allowThemeSwitch: true,
  accentColor: "#e32636",
};

const accentPresets = [
  { name: "Red", color: "#e32636" },
  { name: "Electric Blue", color: "#2563eb" },
  { name: "Purple", color: "#9333ea" },
  { name: "Green", color: "#16a34a" },
  { name: "Orange", color: "#f97316" },
  { name: "Gold", color: "#d4a017" },
  { name: "Pink", color: "#ec4899" },
  { name: "Cyan", color: "#06b6d4" },
  { name: "White", color: "#ffffff" },
  { name: "Black", color: "#171717" },
];

const defaultContent: WebsiteContent = {
  hero: {
    visible: true,
    eyebrow: "RAZZI SHOP — FOOTBALL CULTURE",
    title: "WEAR YOUR PASSION.",
    description:
      "Discover the latest football jerseys and represent your favourite team.",
    buttonText: "SHOP NOW",
    buttonLink: "#products",
  },
  championships: {
    visible: true,
  },
  benefits: {
    visible: true,
    deliveryTitle: "Livraison partout au Maroc",
    deliveryDescription: "Nous livrons dans toutes les villes du Maroc.",
    paymentTitle: "Paiement à la livraison",
    paymentDescription: "Payez votre commande à sa réception.",
    supportTitle: "Service client",
    supportDescription: "Notre équipe est là pour vous aider.",
  },
  products: {
    visible: true,
    eyebrow: "OUR COLLECTION",
    title: "LATEST JERSEYS",
    description: "Discover our latest football collections.",
    buttonText: "VIEW ALL PRODUCTS",
  },
  offer: {
    visible: true,
    eyebrow: "SPECIAL OFFER",
    title: "DON'T MISS THE DEAL",
    description: "Discover our special offers and latest promotions.",
    buttonText: "SHOP NOW",
    buttonLink: "#products",
  },
  footer: {
    visible: true,
    description: "RAZZI SHOP — WEAR YOUR PASSION.",
    whatsapp: "212600000000",
    instagram: "",
    tiktok: "",
  },
  branding: defaultBranding,
};

const sections = [
  {
    id: "hero",
    title: "Hero Section",
    subtitle: "الواجهة الرئيسية",
    icon: Layout,
  },
  {
    id: "championships",
    title: "Championships",
    subtitle: "البطولات والتصنيفات",
    icon: Trophy,
  },
  {
    id: "benefits",
    title: "Store Benefits",
    subtitle: "التوصيل والخدمات",
    icon: Truck,
  },
  {
    id: "products",
    title: "Products Section",
    subtitle: "قسم المنتجات",
    icon: ShoppingBag,
  },
  {
    id: "offer",
    title: "Offer Banner",
    subtitle: "قسم العروض",
    icon: Megaphone,
  },
  {
    id: "footer",
    title: "Footer",
    subtitle: "معلومات أسفل الموقع",
    icon: MessageCircle,
  },
] as const;

type TabId = SectionId | "branding";

function mergeContent(value: Partial<WebsiteContent> | null): WebsiteContent {
  if (!value) return defaultContent;

  return {
    ...defaultContent,
    ...value,
    hero: { ...defaultContent.hero, ...value.hero },
    championships: {
      ...defaultContent.championships,
      ...value.championships,
    },
    benefits: { ...defaultContent.benefits, ...value.benefits },
    products: { ...defaultContent.products, ...value.products },
    offer: { ...defaultContent.offer, ...value.offer },
    footer: { ...defaultContent.footer, ...value.footer },
    branding: {
      ...defaultBranding,
      ...(value.branding || {}),
    },
  };
}

export default function WebsiteControl() {
  const [content, setContent] = useState<WebsiteContent>(defaultContent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );
  const [activeTab, setActiveTab] = useState<TabId>("branding");

  useEffect(() => {
    void loadContent();
  }, []);

  async function loadContent() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      showMessage(
        "Could not load website content: " + error.message,
        "error"
      );
    } else {
      setContent(mergeContent(data?.content as Partial<WebsiteContent> | null));
    }

    setLoading(false);
  }

  function showMessage(
    text: string,
    type: "success" | "error" = "success"
  ) {
    setMessage(text);
    setMessageType(type);
  }

  function updateField(
    section: SectionId,
    field: string,
    value: string | boolean
  ) {
    setContent((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
  }

  function updateBranding(
    field: keyof BrandingSettings,
    value: string | boolean
  ) {
    setContent((current) => ({
      ...current,
      branding: {
        ...current.branding,
        [field]: value,
      },
    }));
  }

  function handleAccentHexChange(value: string) {
    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      updateBranding("accentColor", value);
    }
  }

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    showMessage("");

    if (!file.type.startsWith("image/")) {
      showMessage("Please select a valid image file.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Logo must be smaller than 5 MB.", "error");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const extension = (
        file.name.split(".").pop() || "png"
      ).toLowerCase().replace(/[^a-z0-9]/g, "");

      const filePath = `products/site-images/logo-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      updateBranding("logoUrl", data.publicUrl);

      showMessage(
        "Logo uploaded. Press Save Changes to publish it."
      );

      window.dispatchEvent(new Event("razzi-site-branding-updated"));
    } catch (err) {
      showMessage(
        err instanceof Error ? err.message : "Logo upload failed.",
        "error"
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function saveContent() {
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("site_content").upsert(
      {
        id: 1,
        content,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) {
      showMessage(`Save failed: ${error.message}`, "error");
    } else {
      showMessage("Changes saved successfully!");
      window.dispatchEvent(new Event("razzi-site-branding-updated"));
      window.dispatchEvent(new Event("razzi-theme-updated"));
    }

    setSaving(false);
  }

  function renderField(
    section: SectionId,
    field: string,
    label: string,
    multiline = false
  ) {
    const value = content[section][field];

    return (
      <label className="wc-field" key={field}>
        <span>{label}</span>

        {multiline ? (
          <textarea
            value={String(value ?? "")}
            onChange={(event) =>
              updateField(section, field, event.target.value)
            }
            rows={3}
          />
        ) : (
          <input
            value={String(value ?? "")}
            onChange={(event) =>
              updateField(section, field, event.target.value)
            }
          />
        )}
      </label>
    );
  }

  if (loading) {
    return (
      <div className="wc-loading">
        <RefreshCw size={22} className="wc-spin" />
        <span>Loading website settings...</span>
      </div>
    );
  }

  const currentSection =
    activeTab === "branding" ? null : content[activeTab];

  const branding = content.branding;

  return (
    <div className="wc-container">
      <div className="wc-header">
        <div className="wc-header-icon">
          <Globe size={23} />
        </div>

        <div>
          <span className="wc-kicker">STOREFRONT MANAGEMENT</span>
          <h2>Website Control</h2>
          <p>Manage your website content and appearance without editing code.</p>
        </div>
      </div>

      <div className="wc-layout">
        <aside className="wc-sidebar">
          <div className="wc-sidebar-title">WEBSITE SETTINGS</div>

          <button
            type="button"
            className={`wc-tab ${activeTab === "branding" ? "active" : ""}`}
            onClick={() => setActiveTab("branding")}
          >
            <Palette size={18} />
            <span>
              <strong>Branding & Appearance</strong>
              <small>الاسم، اللوغو والألوان</small>
            </span>
          </button>

          <div className="wc-sidebar-divider" />
          <div className="wc-sidebar-title">WEBSITE SECTIONS</div>

          {sections.map((section) => {
            const Icon = section.icon;
            const active = activeTab === section.id;

            return (
              <button
                type="button"
                key={section.id}
                className={`wc-tab ${active ? "active" : ""}`}
                onClick={() => setActiveTab(section.id)}
              >
                <Icon size={18} />
                <span>
                  <strong>{section.title}</strong>
                  <small>{section.subtitle}</small>
                </span>
              </button>
            );
          })}
        </aside>

        <main className="wc-editor">
          {activeTab === "branding" ? (
            <>
              <div className="wc-editor-heading">
                <div>
                  <span className="wc-kicker">STORE IDENTITY</span>
                  <h3>Branding & Appearance</h3>
                </div>
                <span className="wc-heading-icon">
                  <Palette size={20} />
                </span>
              </div>

              <div className="wc-status-note">
                Change your store name, logo, brand colors and default website
                appearance.
              </div>

              {/* WEBSITE ACCENT COLOR */}
              <section className="wc-brand-block">
                <div className="wc-block-heading">
                  <Paintbrush size={19} />
                  <div>
                    <h4>Website Accent Color</h4>
                    <p>
                      اختار اللون الرئيسي ديال الموقع. غادي يتطبق على الأزرار
                      والعناوين والتفاصيل فـ Dark وWhite Mode.
                    </p>
                  </div>
                </div>

                <div className="wc-accent-picker">
                  <div className="wc-accent-main">
                    <label className="wc-color-field">
                      <span>Choose any color</span>
                      <div className="wc-color-control">
                        <input
                          type="color"
                          value={branding.accentColor}
                          onChange={(event) =>
                            updateBranding("accentColor", event.target.value)
                          }
                        />
                        <input
                          className="wc-color-value"
                          value={branding.accentColor}
                          onChange={(event) =>
                            handleAccentHexChange(event.target.value)
                          }
                          placeholder="#e32636"
                          maxLength={7}
                        />
                      </div>
                    </label>

                    <div
                      className="wc-accent-preview"
                      style={{ backgroundColor: branding.accentColor }}
                    >
                      <span>COLOR PREVIEW</span>
                      <strong>{branding.accentColor}</strong>
                    </div>
                  </div>

                  <div className="wc-accent-presets">
                    <span className="wc-accent-presets-title">
                      QUICK COLOR PRESETS
                    </span>

                    <div className="wc-accent-swatches">
                      {accentPresets.map((preset) => (
                        <button
                          type="button"
                          key={preset.color}
                          title={preset.name}
                          aria-label={`Choose ${preset.name}`}
                          className={
                            branding.accentColor.toLowerCase() ===
                            preset.color.toLowerCase()
                              ? "selected"
                              : ""
                          }
                          style={{ backgroundColor: preset.color }}
                          onClick={() =>
                            updateBranding("accentColor", preset.color)
                          }
                        >
                          {branding.accentColor.toLowerCase() ===
                            preset.color.toLowerCase() && (
                            <CheckCircle size={17} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="wc-accent-demo">
                    <span>BUTTON PREVIEW</span>
                    <button
                      type="button"
                      style={{
                        backgroundColor: branding.accentColor,
                        borderColor: branding.accentColor,
                      }}
                    >
                      SAMPLE BUTTON
                    </button>
                  </div>

                  <small className="wc-accent-help">
                    اللون الافتراضي هو الأحمر #e32636. التغييرات كتولي منشورة
                    فالموقع من بعد الضغط على Save Changes.
                  </small>
                </div>
              </section>

              <section className="wc-brand-block">
                <div className="wc-block-heading">
                  <Type size={19} />
                  <div>
                    <h4>Website Name</h4>
                    <p>كتب كل كلمة بوحدها وحدد اللون ديالها.</p>
                  </div>
                </div>

                <div className="wc-fields wc-two-columns">
                  <label className="wc-field">
                    <span>First word</span>
                    <input
                      value={branding.word1}
                      onChange={(event) =>
                        updateBranding("word1", event.target.value)
                      }
                      placeholder="RAZZI"
                    />
                  </label>

                  <label className="wc-field">
                    <span>Second word</span>
                    <input
                      value={branding.word2}
                      onChange={(event) =>
                        updateBranding("word2", event.target.value)
                      }
                      placeholder="SHOP."
                    />
                  </label>
                </div>

                <div className="wc-fields wc-two-columns">
                  <label className="wc-color-field">
                    <span>First word color</span>
                    <div className="wc-color-control">
                      <input
                        type="color"
                        value={branding.word1Color}
                        onChange={(event) =>
                          updateBranding("word1Color", event.target.value)
                        }
                      />
                      <input
                        className="wc-color-value"
                        value={branding.word1Color}
                        onChange={(event) =>
                          updateBranding("word1Color", event.target.value)
                        }
                      />
                    </div>
                  </label>

                  <label className="wc-color-field">
                    <span>Second word color</span>
                    <div className="wc-color-control">
                      <input
                        type="color"
                        value={branding.word2Color}
                        onChange={(event) =>
                          updateBranding("word2Color", event.target.value)
                        }
                      />
                      <input
                        className="wc-color-value"
                        value={branding.word2Color}
                        onChange={(event) =>
                          updateBranding("word2Color", event.target.value)
                        }
                      />
                    </div>
                  </label>
                </div>

                <div className="wc-brand-preview">
                  <span>LIVE NAME PREVIEW</span>
                  <div>
                    <strong style={{ color: branding.word1Color }}>
                      {branding.word1 || "RAZZI"}
                    </strong>
                    <strong style={{ color: branding.word2Color }}>
                      {branding.word2 || "SHOP."}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="wc-brand-block">
                <div className="wc-block-heading">
                  <ImagePlus size={19} />
                  <div>
                    <h4>Website Logo</h4>
                    <p>Upload the logo that you want to display on your store.</p>
                  </div>
                </div>

                <div className="wc-logo-area">
                  <div className="wc-logo-preview">
                    {branding.logoUrl ? (
                      <img src={branding.logoUrl} alt="Website logo preview" />
                    ) : (
                      <div className="wc-logo-empty">
                        <ImagePlus size={30} />
                        <span>No logo uploaded</span>
                      </div>
                    )}
                  </div>

                  <div className="wc-logo-actions">
                    <label className="wc-upload-button">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        disabled={uploading}
                      />
                      {uploading ? (
                        <>
                          <RefreshCw size={16} className="wc-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload size={16} />
                          {branding.logoUrl ? "Change Logo" : "Upload Logo"}
                        </>
                      )}
                    </label>

                    {branding.logoUrl && (
                      <button
                        type="button"
                        className="wc-remove-logo"
                        onClick={() => updateBranding("logoUrl", "")}
                      >
                        Remove logo
                      </button>
                    )}

                    <small>PNG, JPG or WEBP · Maximum 5 MB</small>
                  </div>
                </div>
              </section>

              {/* HEADER BRAND DISPLAY MODE */}
              <section className="wc-brand-block">
                <div className="wc-block-heading">
                  <Layout size={19} />
                  <div>
                    <h4>Header Brand Display</h4>
                    <p>اختار شنو بغيتي يبان فـ Header ديال الموقع.</p>
                  </div>
                </div>

                <div className="wc-brand-display-buttons">
                  <button
                    type="button"
                    className={branding.displayMode === "logo" ? "active" : ""}
                    onClick={() => updateBranding("displayMode", "logo")}
                  >
                    LOGO ONLY
                  </button>

                  <button
                    type="button"
                    className={branding.displayMode === "name" ? "active" : ""}
                    onClick={() => updateBranding("displayMode", "name")}
                  >
                    NAME ONLY
                  </button>

                  <button
                    type="button"
                    className={branding.displayMode === "both" ? "active" : ""}
                    onClick={() => updateBranding("displayMode", "both")}
                  >
                    LOGO + NAME
                  </button>
                </div>

                {!branding.logoUrl && branding.displayMode !== "name" && (
                  <div className="wc-status-note">
                    مازال ما رفعتي حتى لوغو. خاصك ترفع اللوغو باش يبان فـ Header.
                  </div>
                )}
              </section>

              <section className="wc-brand-block">
                <div className="wc-block-heading">
                  <Sun size={19} />
                  <div>
                    <h4>Website Appearance</h4>
                    <p>حدد المظهر اللي غادي يبان للزوار أول مرة.</p>
                  </div>
                </div>

                <div className="wc-theme-options">
                  <button
                    type="button"
                    className={`wc-theme-option ${
                      branding.defaultTheme === "dark" ? "selected" : ""
                    }`}
                    onClick={() => updateBranding("defaultTheme", "dark")}
                  >
                    <span className="wc-theme-icon dark">
                      <Moon size={23} />
                    </span>
                    <strong>Dark Mode</strong>
                    <small>Black background</small>
                    {branding.defaultTheme === "dark" && (
                      <CheckCircle size={17} className="wc-theme-check" />
                    )}
                  </button>

                  <button
                    type="button"
                    className={`wc-theme-option ${
                      branding.defaultTheme === "light" ? "selected" : ""
                    }`}
                    onClick={() => updateBranding("defaultTheme", "light")}
                  >
                    <span className="wc-theme-icon light">
                      <Sun size={23} />
                    </span>
                    <strong>White Mode</strong>
                    <small>Light background</small>
                    {branding.defaultTheme === "light" && (
                      <CheckCircle size={17} className="wc-theme-check" />
                    )}
                  </button>
                </div>

                <label className="wc-switch-row">
                  <span className="wc-switch-text">
                    <strong>Allow visitors to change theme</strong>
                    <small>
                      Give visitors the option to switch between Dark and White
                      Mode.
                    </small>
                  </span>

                  <input
                    type="checkbox"
                    checked={branding.allowThemeSwitch}
                    onChange={(event) =>
                      updateBranding("allowThemeSwitch", event.target.checked)
                    }
                  />
                  <span className="wc-switch-ui" />
                </label>
              </section>
            </>
          ) : (
            <>
              <div className="wc-editor-heading">
                <div>
                  <span className="wc-kicker">SECTION EDITOR</span>
                  <h3>
                    {sections.find((item) => item.id === activeTab)?.title}
                  </h3>
                </div>

                <button
                  type="button"
                  className={`wc-visibility ${
                    currentSection?.visible ? "is-visible" : "is-hidden"
                  }`}
                  onClick={() =>
                    updateField(
                      activeTab as SectionId,
                      "visible",
                      !currentSection?.visible
                    )
                  }
                >
                  {currentSection?.visible ? (
                    <Eye size={16} />
                  ) : (
                    <EyeOff size={16} />
                  )}
                  {currentSection?.visible ? "Published" : "Hidden"}
                </button>
              </div>

              <div className="wc-status-note">
                {currentSection?.visible
                  ? "This section is marked as published."
                  : "This section is marked as hidden."}
                {" "}Changes will be saved to your website when you press Save Changes.
              </div>

              {activeTab === "hero" && (
                <div className="wc-fields">
                  {renderField("hero", "eyebrow", "Small heading")}
                  {renderField("hero", "title", "Main title")}
                  {renderField("hero", "description", "Description", true)}
                  {renderField("hero", "buttonText", "Button text")}
                  {renderField("hero", "buttonLink", "Button link")}
                </div>
              )}

              {activeTab === "championships" && (
                <div className="wc-info-panel">
                  <Trophy size={25} />
                  <div>
                    <strong>Championships & Teams</strong>
                    <p>
                      هنا تقدر تتحكم واش قسم البطولات والتصنيفات يبان فالموقع.
                      تفاصيل البطولات والفرق كتتعدل من قسم Categories & Teams.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "benefits" && (
                <div className="wc-fields">
                  {renderField("benefits", "deliveryTitle", "Delivery title")}
                  {renderField(
                    "benefits",
                    "deliveryDescription",
                    "Delivery description",
                    true
                  )}
                  {renderField("benefits", "paymentTitle", "Payment title")}
                  {renderField(
                    "benefits",
                    "paymentDescription",
                    "Payment description",
                    true
                  )}
                  {renderField("benefits", "supportTitle", "Support title")}
                  {renderField(
                    "benefits",
                    "supportDescription",
                    "Support description",
                    true
                  )}
                </div>
              )}

              {activeTab === "products" && (
                <div className="wc-fields">
                  {renderField("products", "eyebrow", "Small heading")}
                  {renderField("products", "title", "Section title")}
                  {renderField("products", "description", "Description", true)}
                  {renderField("products", "buttonText", "Button text")}
                </div>
              )}

              {activeTab === "offer" && (
                <div className="wc-fields">
                  {renderField("offer", "eyebrow", "Small heading")}
                  {renderField("offer", "title", "Offer title")}
                  {renderField("offer", "description", "Description", true)}
                  {renderField("offer", "buttonText", "Button text")}
                  {renderField("offer", "buttonLink", "Button link")}
                </div>
              )}

              {activeTab === "footer" && (
                <div className="wc-fields">
                  {renderField(
                    "footer",
                    "description",
                    "Footer description",
                    true
                  )}
                  {renderField("footer", "whatsapp", "WhatsApp number")}
                  {renderField("footer", "instagram", "Instagram link")}
                  {renderField("footer", "tiktok", "TikTok link")}
                </div>
              )}
            </>
          )}

          {message && (
            <div className={`wc-message ${messageType}`}>
              {messageType === "success" ? (
                <CheckCircle size={17} />
              ) : (
                <EyeOff size={17} />
              )}
              {message}
            </div>
          )}

          <div className="wc-actions">
            <button
              type="button"
              className="wc-reset-button"
              onClick={loadContent}
              disabled={saving || uploading}
            >
              <RefreshCw size={16} />
              Reload
            </button>

            <button
              type="button"
              className="wc-save-button"
              onClick={saveContent}
              disabled={saving || uploading}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}


import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { supabase } from "../supabase";

type Settings = {
  name_number_price: number;
  patch_price: number;
};

export default function ProductOptionsSettings() {
  const [settings, setSettings] = useState<Settings>({
    name_number_price: 30,
    patch_price: 10,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase
        .from("shop_settings")
        .select("name_number_price, patch_price")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
      } else if (data) {
        setSettings({
          name_number_price: Number(data.name_number_price ?? 30),
          patch_price: Number(data.patch_price ?? 10),
        });
      }

      setLoading(false);
    }

    void loadSettings();
  }, []);

  async function saveSettings() {
    if (settings.name_number_price < 0 || settings.patch_price < 0) {
      setMessage("Price must be 0 or more.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("shop_settings")
      .update({
        name_number_price: settings.name_number_price,
        patch_price: settings.patch_price,
      })
      .eq("id", 1);

    setMessage(error ? error.message : "Settings saved successfully.");
    setSaving(false);
  }

  return (
    <section className="admin-extra-section">
      <h4>GLOBAL CUSTOMIZATION PRICES</h4>
      <p>These prices apply to all products where the option is enabled.</p>

      {loading ? (
        <p>Loading settings...</p>
      ) : (
        <>
          <label>
            Name & Number price (MAD)
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.name_number_price}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  name_number_price: Number(e.target.value),
                })
              }
            />
          </label>

          <label>
            Patch price (MAD)
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.patch_price}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  patch_price: Number(e.target.value),
                })
              }
            />
          </label>

          <button type="button" onClick={() => void saveSettings()} disabled={saving}>
            <Save size={16} />
            {saving ? "SAVING..." : "SAVE PRICES"}
          </button>
        </>
      )}

      {message && <p>{message}</p>}
    </section>
  );
}

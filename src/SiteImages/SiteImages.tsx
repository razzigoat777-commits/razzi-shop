import { useEffect, useState } from "react";
import {
  ImagePlus,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../supabase";
import "./SiteImages.css";

type SiteImage = {
  id: number;
  image_key: string;
  image_url: string;
};

export default function SiteImages() {
  const [image, setImage] = useState<SiteImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const imageKey = "hero_background";

  const loadImage = async () => {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await supabase
      .from("site_images")
      .select("*")
      .eq("image_key", imageKey)
      .maybeSingle();

    if (loadError) {
      setError(loadError.message);
    } else {
      setImage(data);
    }

    setLoading(false);
  };

  useEffect(() => {
    void loadImage();
  }, []);

  const handleUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setMessage("");
    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please select an image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const extension = file.name.split(".").pop() || "jpg";
      const filePath = `products/site-images/${imageKey}-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      const imageUrl = publicData.publicUrl;

      const { error: saveError } = await supabase
        .from("site_images")
        .upsert(
          {
            image_key: imageKey,
            image_url: imageUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "image_key" }
        );

      if (saveError) throw saveError;

      setMessage("Image updated successfully!");

      await loadImage();

      window.dispatchEvent(
        new Event("razzi-hero-background-updated")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <section className="site-images">
      <div className="site-images-heading">
        <div>
          <span className="site-images-eyebrow">
            WEBSITE CUSTOMIZATION
          </span>
          <h2>Site Images</h2>
          <p>Manage the main images displayed on your website.</p>
        </div>

        <button
          className="site-images-refresh"
          type="button"
          onClick={loadImage}
          disabled={loading || uploading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="site-image-card">
        <div className="site-image-card-heading">
          <div className="site-image-icon">
            <ImagePlus size={20} />
          </div>

          <div>
            <h3>Hero Background</h3>
            <p>Main background image at the top of your website.</p>
          </div>
        </div>

        <div className="site-image-preview">
          {loading ? (
            <div className="site-image-placeholder">
              <RefreshCw size={24} className="site-image-spinner" />
              <span>Loading image...</span>
            </div>
          ) : image?.image_url ? (
            <img src={image.image_url} alt="Hero background preview" />
          ) : (
            <div className="site-image-placeholder">
              <ImagePlus size={30} />
              <span>No custom image uploaded yet</span>
            </div>
          )}
        </div>

        <label className="site-image-upload">
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            disabled={uploading}
          />

          {uploading ? (
            <>
              <RefreshCw size={17} className="site-image-spinner" />
              Uploading...
            </>
          ) : (
            <>
              <Upload size={17} />
              {image ? "Change Image" : "Upload Image"}
            </>
          )}
        </label>

        <span className="site-image-hint">
          JPG, PNG or WEBP · Maximum 5 MB
        </span>
      </div>

      {message && (
        <div className="site-image-message success">
          <CheckCircle size={17} />
          {message}
        </div>
      )}

      {error && (
        <div className="site-image-message error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}
    </section>
  );
}
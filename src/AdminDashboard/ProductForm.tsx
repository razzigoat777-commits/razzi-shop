
import {
  Plus,
  Save,
  ImagePlus,
  Upload,
  Star,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Trophy,
  X,
} from "lucide-react";

import type { ProductFormProps } from "../adminTypes";

export default function ProductForm({
  form,
  updateField,
  categories,
  isFootballCategory,
  availableLeagues,
  availableClubs,
  selectedLeagueId,
  selectedClubId,
  selectedLeague,
  selectedClub,
  selectedSizes,
  stock,
  customSize,
  gallery,
  editingId,
  saving,
  error,
  setSelectedLeagueId,
  setSelectedClubId,
  setCustomSize,
  handleCategoryChange,
  handleLeagueChange,
  handleClubChange,
  handleTeamNameChange,
  toggleSize,
  addCustomSize,
  updateStock,
  handleImagesChange,
  removeImage,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  return (
    <form className="admin-product-form" onSubmit={onSubmit}>
      <h3>
        {editingId === null ? "ADD NEW PRODUCT" : "EDIT PRODUCT"}
      </h3>

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-form-grid">
        <label>
          Product name
          <input
            required
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="Morocco Home Jersey 2026"
          />
        </label>

        <label className="admin-category-field">
          PRODUCT CATEGORY
          <select
            required
            value={form.category}
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            {categories.length === 0 && (
              <option value="">No active categories available</option>
            )}

            {categories.map((category) => (
              <option key={category.id} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        {isFootballCategory ? (
          <div className="admin-product-location">
            <div className="admin-location-heading">
              <div className="admin-location-icon">
                <MapPin size={21} />
              </div>

              <div>
                <span>PRODUCT ORGANIZATION</span>
                <h4>TEAM INFORMATION</h4>
                <p>
                  Write the team name directly. Competition and club
                  selection are optional.
                </p>
              </div>

              <span className="admin-location-required">
                OPTIONAL LINKS
              </span>
            </div>

            <label className="admin-team-name-field">
              TEAM / NATIONAL TEAM NAME
              <input
                required
                value={form.team}
                onChange={(e) => handleTeamNameChange(e.target.value)}
                placeholder={
                  form.category === "NATIONAL TEAMS"
                    ? "Morocco"
                    : "Real Madrid"
                }
              />
              <small>
                This name is used to organize and display the product in
                your shop.
              </small>
            </label>

            <div className="admin-location-steps">
              <div className="admin-location-step">
                <span className="admin-step-number">01</span>
                <div>
                  <strong>LEAGUE / COMPETITION</strong>
                  <small>Optional — you can skip this step.</small>
                </div>
              </div>

              <div className="admin-location-step">
                <span className="admin-step-number">02</span>
                <div>
                  <strong>CLUB / TEAM</strong>
                  <small>
                    Optional — you can type the team name above.
                  </small>
                </div>
              </div>
            </div>

            <div className="admin-location-fields admin-visual-pickers">
              <div className="admin-picker-section">
                <div className="admin-picker-title">
                  <div>
                    <span className="admin-picker-step">01</span>
                    <div>
                      <strong>SELECT LEAGUE / COMPETITION</strong>
                      <small>
                        Optional — choose a competition if you want
                      </small>
                    </div>
                  </div>

                  <span className="admin-picker-count">
                    {availableLeagues.length} AVAILABLE
                  </span>
                </div>

                {availableLeagues.length > 0 ? (
                  <div className="admin-choice-grid">
                    {availableLeagues.map((league) => {
                      const isSelected =
                        selectedLeagueId === String(league.id);

                      return (
                        <button
                          type="button"
                          key={league.id}
                          className={`admin-choice-card ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() =>
                            handleLeagueChange(
                              isSelected ? "" : String(league.id)
                            )
                          }
                        >
                          <span className="admin-choice-check">
                            {isSelected && <CheckCircle2 size={18} />}
                          </span>

                          <span className="admin-choice-logo">
                            {league.logo_url ? (
                              <img src={league.logo_url} alt={league.name} />
                            ) : (
                              <Trophy size={25} />
                            )}
                          </span>

                          <strong>{league.name}</strong>

                          <small>
                            {league.kind === "national_teams"
                              ? "NATIONAL TEAMS"
                              : league.kind === "cup"
                                ? "CUP COMPETITION"
                                : "LEAGUE"}
                          </small>

                          {!league.is_active && (
                            <span className="admin-choice-hidden">
                              HIDDEN
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="admin-picker-empty">
                    <Trophy size={23} />
                    <strong>NO COMPETITIONS FOUND</strong>
                    <span>
                      No problem. You can skip this step and save the
                      product using the team name above.
                    </span>
                  </div>
                )}

                {selectedLeagueId && (
                  <button
                    type="button"
                    className="admin-cancel-button"
                    onClick={() => {
                      setSelectedLeagueId("");
                      setSelectedClubId("");
                    }}
                  >
                    CLEAR COMPETITION
                  </button>
                )}
              </div>

              <div className="admin-picker-section">
                <div className="admin-picker-title">
                  <div>
                    <span className="admin-picker-step">02</span>
                    <div>
                      <strong>SELECT CLUB / TEAM</strong>
                      <small>
                        {selectedLeague
                          ? `Optional — teams from ${selectedLeague.name}`
                          : "Optional — choose a competition first"}
                      </small>
                    </div>
                  </div>

                  <span className="admin-picker-count">
                    {selectedLeagueId
                      ? `${availableClubs.length} TEAMS`
                      : "OPTIONAL"}
                  </span>
                </div>

                {!selectedLeagueId ? (
                  <div className="admin-picker-empty">
                    <ShoppingBag size={23} />
                    <strong>THIS STEP IS OPTIONAL</strong>
                    <span>
                      You can skip it. The team name you entered above
                      will be saved with the product.
                    </span>
                  </div>
                ) : availableClubs.length > 0 ? (
                  <div className="admin-choice-grid admin-club-choice-grid">
                    {availableClubs.map((club) => {
                      const isSelected =
                        selectedClubId === String(club.id);

                      return (
                        <button
                          type="button"
                          key={club.id}
                          className={`admin-choice-card admin-club-card ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() =>
                            handleClubChange(
                              isSelected ? "" : String(club.id)
                            )
                          }
                        >
                          <span className="admin-choice-check">
                            {isSelected && <CheckCircle2 size={18} />}
                          </span>

                          <span className="admin-choice-logo">
                            {club.logo_url ? (
                              <img src={club.logo_url} alt={club.name} />
                            ) : (
                              <ShieldCheck size={25} />
                            )}
                          </span>

                          <strong>{club.name}</strong>

                          <small>
                            {club.is_active
                              ? "AVAILABLE TEAM"
                              : "HIDDEN TEAM"}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="admin-picker-empty">
                    <ShoppingBag size={23} />
                    <strong>NO TEAMS IN THIS COMPETITION</strong>
                    <span>
                      You can still save the product using the team
                      name entered above.
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="admin-location-summary">
              {selectedLeague && selectedClub ? (
                <>
                  <CheckCircle2 size={19} />
                  <span>
                    PRODUCT LOCATION:
                    <strong> {selectedLeague.name}</strong>
                    {" → "}
                    <strong>{selectedClub.name}</strong>
                  </span>
                </>
              ) : (
                <>
                  <MapPin size={18} />
                  <span>
                    Competition and club selection are optional. Your
                    manually entered team name will be saved.
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <label>
            Team / Brand name
            <input
              required
              value={form.team}
              onChange={(e) => updateField("team", e.target.value)}
              placeholder="Brand or product group"
            />
            <small>
              Enter the brand or group for this product.
            </small>
          </label>
        )}

        <label>
          Price (DH)
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => updateField("price", e.target.value)}
            placeholder="249"
          />
        </label>

        <label>
          Old price (DH)
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.old_price}
            onChange={(e) => updateField("old_price", e.target.value)}
            placeholder="299"
          />
        </label>

        <div className="admin-image-field">
          <div className="admin-image-heading">
            <span>PRODUCT GALLERY</span>
            <strong>{gallery.length} / 8 IMAGES</strong>
          </div>

          <label className="admin-upload-area">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              onChange={handleImagesChange}
              disabled={gallery.length >= 8}
            />

            <ImagePlus size={28} />
            <strong>CHOOSE MULTIPLE IMAGES</strong>
            <span>JPG, PNG, WEBP · MAX 5 MB EACH</span>

            <span className="admin-upload-hint">
              <Upload size={14} />
              Select up to 8 images from your computer
            </span>
          </label>

          {gallery.length > 0 && (
            <div className="admin-gallery-preview">
              {gallery.map((item, index) => (
                <div
                  className="admin-gallery-item"
                  key={`${item.url}-${index}`}
                >
                  <img
                    src={item.url}
                    alt={`Product image ${index + 1}`}
                  />

                  {index === 0 && (
                    <span className="admin-main-image-label">MAIN</span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remove image"
                  >
                    <X size={15} />
                  </button>

                  <small>IMAGE {index + 1}</small>
                </div>
              ))}
            </div>
          )}

          <p className="admin-gallery-note">
            First image is the main product image. You can add, remove
            and reorder images later.
          </p>
        </div>

        <label className="admin-full-field">
          Product description
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Write product details..."
          />
        </label>

        <div className="admin-full-field admin-extra-section">
          <h4>AVAILABLE SIZES & STOCK</h4>
          <p>Choose the sizes available for this product.</p>

          <div className="admin-size-options">
            {["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((size) => {
              const selected = selectedSizes.includes(size);

              return (
                <button
                  key={size}
                  type="button"
                  className={`admin-size-button ${selected ? "selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => toggleSize(size)}
                >
                  {size}
                </button>
              );
            })}
          </div>

          <div className="admin-custom-size">
            <input
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="Custom size..."
            />

            <button type="button" onClick={addCustomSize}>
              <Plus size={16} />
              ADD SIZE
            </button>
          </div>

          {selectedSizes.length > 0 && (
            <div className="admin-stock-grid">
              {selectedSizes.map((size) => (
                <label key={size}>
                  <span>{size} STOCK</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stock[size] ?? 0}
                    onChange={(e) => updateStock(size, e.target.value)}
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="admin-full-field admin-extra-section">
          <h4>CUSTOMIZATION SETTINGS</h4>

          <label className="admin-toggle-row">
            <input
              type="checkbox"
              checked={form.name_number_enabled}
              onChange={(e) =>
                updateField("name_number_enabled", e.target.checked)
              }
            />
            <span>Enable Name & Number</span>
          </label>

          <label className="admin-toggle-row">
            <input
              type="checkbox"
              checked={form.patch_enabled}
              onChange={(e) => updateField("patch_enabled", e.target.checked)}
            />
            <span>Enable Patch</span>
          </label>
        </div>

        <div className="admin-full-field admin-extra-section">
          <h4>PROMOTION SETTINGS</h4>

          <label className="admin-toggle-row">
            <input
              type="checkbox"
              checked={form.promo_enabled}
              onChange={(e) => updateField("promo_enabled", e.target.checked)}
            />
            <span>Enable promotion</span>
          </label>

          {form.promo_enabled && (
            <div className="admin-form-grid admin-inner-grid">
              <label>
                Promotion price (DH)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.promo_price}
                  onChange={(e) =>
                    updateField("promo_price", e.target.value)
                  }
                  placeholder="199"
                />
              </label>

              <label>
                Promotion starts
                <input
                  type="datetime-local"
                  value={form.promo_start}
                  onChange={(e) =>
                    updateField("promo_start", e.target.value)
                  }
                />
              </label>

              <label>
                Promotion ends
                <input
                  type="datetime-local"
                  value={form.promo_end}
                  onChange={(e) => updateField("promo_end", e.target.value)}
                />
              </label>
            </div>
          )}
        </div>

        <div className="admin-full-field admin-extra-section">
          <h4>PUBLICATION SETTINGS</h4>

          <label>
            Product status
            <select
              value={form.status}
              onChange={(e) => updateField("status", e.target.value)}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>

          <div className="admin-form-grid admin-inner-grid">
            <label>
              Publish at (optional)
              <input
                type="datetime-local"
                value={form.publish_at}
                onChange={(e) => updateField("publish_at", e.target.value)}
              />
            </label>

            <label>
              Hide at (optional)
              <input
                type="datetime-local"
                value={form.hide_at}
                onChange={(e) => updateField("hide_at", e.target.value)}
              />
            </label>
          </div>

          <label className="admin-toggle-row">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => updateField("featured", e.target.checked)}
            />
            <Star size={17} />
            <span>Featured product</span>
          </label>
        </div>

        <label className="admin-full-field">
          Product tag
          <input
            value={form.tag}
            onChange={(e) => updateField("tag", e.target.value)}
            placeholder="NEW / BEST SELLER / SALE"
          />
        </label>
      </div>

      <div className="admin-form-actions">
        <button
          type="button"
          className="admin-cancel-button"
          onClick={onCancel}
        >
          CANCEL
        </button>

        <button
          type="submit"
          className="admin-save-button"
          disabled={saving || categories.length === 0}
        >
          <Save size={17} />
          {saving ? "SAVING PRODUCT..." : "SAVE PRODUCT"}
        </button>
      </div>
    </form>
  );
}

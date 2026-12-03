
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  Archive,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase } from "../supabase";
import "./KitArchive.css";

type KitType = "Home" | "Away" | "Third";
type KitStatus = "draft" | "published";

type KitImage = {
  url: string;
  path?: string;
  file?: File;
};

type KitRecord = {
  id: number;
  league: string;
  season: string;
  club_name: string;
  kit_type: KitType;
  images: string[];
  status: KitStatus;
  created_at: string;
};

type ClubRecord = {
  id: number;
  league: string;
  season: string;
  club_name: string;
};

const LEAGUES = [
  "Premier League",
  "La Liga",
  "Serie A",
  "Bundesliga",
  "Ligue 1",
];

const SEASONS = Array.from({ length: 18 }, (_, index) => {
  const start = 2008 + index;
  return `${start}/${String(start + 1).slice(-2)}`;
});

const EMPTY_FORM = {
  league: "Premier League",
  season: "2025/26",
  club_name: "",
  kit_type: "Home" as KitType,
  status: "draft" as KitStatus,
};

function getStoragePath(url: string) {
  const marker = "/storage/v1/object/public/kit-archive-images/";

  try {
    const index = url.indexOf(marker);
    if (index === -1) return null;
    return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
  } catch {
    return null;
  }
}

export default function KitArchive() {
  const [kits, setKits] = useState<KitRecord[]>([]);
  const [clubs, setClubs] = useState<ClubRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingClubs, setLoadingClubs] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [clubsError, setClubsError] = useState("");

  const [search, setSearch] = useState("");
  const [leagueFilter, setLeagueFilter] = useState("All");
  const [seasonFilter, setSeasonFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState<KitImage[]>([]);

  // =========================================
  // LOAD KITS
  // =========================================

  const loadKits = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await supabase
      .from("kit_archive")
      .select("*")
      .order("season", { ascending: false })
      .order("league", { ascending: true })
      .order("club_name", { ascending: true });

    if (loadError) {
      setError(loadError.message);
      setKits([]);
    } else {
      setKits((data ?? []) as KitRecord[]);
    }

    setLoading(false);
  }, []);

  // =========================================
  // LOAD CLUBS BY LEAGUE + SEASON
  // =========================================

  const loadClubs = useCallback(async (league: string, season: string) => {
    setLoadingClubs(true);
    setClubsError("");
    setClubs([]);

    const { data, error: loadError } = await supabase
      .from("kit_archive_clubs")
      .select("id, league, season, club_name")
      .eq("league", league)
      .eq("season", season)
      .order("club_name", { ascending: true });

    if (loadError) {
      setClubsError(loadError.message);
      setClubs([]);
    } else {
      setClubs((data ?? []) as ClubRecord[]);
    }

    setLoadingClubs(false);
  }, []);

  useEffect(() => {
    void loadKits();
  }, [loadKits]);

  useEffect(() => {
    if (formOpen) {
      void loadClubs(form.league, form.season);
    }
  }, [formOpen, form.league, form.season, loadClubs]);

  // =========================================
  // FILTER KITS
  // =========================================

  const filteredKits = useMemo(() => {
    const query = search.trim().toLowerCase();

    return kits.filter((kit) => {
      const matchesSearch =
        !query ||
        [kit.club_name, kit.league, kit.season, kit.kit_type]
          .some((value) => value.toLowerCase().includes(query));

      return (
        matchesSearch &&
        (leagueFilter === "All" || kit.league === leagueFilter) &&
        (seasonFilter === "All" || kit.season === seasonFilter) &&
        (statusFilter === "All" || kit.status === statusFilter)
      );
    });
  }, [kits, search, leagueFilter, seasonFilter, statusFilter]);

  // =========================================
  // FORM
  // =========================================

  const resetForm = () => {
    images.forEach((image) => {
      if (image.file) URL.revokeObjectURL(image.url);
    });

    setForm(EMPTY_FORM);
    setImages([]);
    setEditingId(null);
    setError("");
    setClubsError("");
    setFormOpen(false);
  };

  const openNew = () => {
    images.forEach((image) => {
      if (image.file) URL.revokeObjectURL(image.url);
    });

    setForm(EMPTY_FORM);
    setImages([]);
    setEditingId(null);
    setError("");
    setClubsError("");
    setFormOpen(true);
  };

  const openEdit = (kit: KitRecord) => {
    images.forEach((image) => {
      if (image.file) URL.revokeObjectURL(image.url);
    });

    setEditingId(kit.id);

    setForm({
      league: kit.league,
      season: kit.season,
      club_name: kit.club_name,
      kit_type: kit.kit_type,
      status: kit.status,
    });

    setImages(
      (kit.images ?? []).map((url) => ({
        url,
        path: getStoragePath(url) ?? undefined,
      }))
    );

    setError("");
    setClubsError("");
    setFormOpen(true);
  };

  // =========================================
  // IMAGE UPLOAD
  // =========================================

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) return;

    const remaining = 8 - images.length;

    if (remaining <= 0) {
      setError("You can add a maximum of 8 images per kit.");
      return;
    }

    const accepted: KitImage[] = [];

    for (const file of files.slice(0, remaining)) {
      if (!file.type.startsWith("image/")) {
        setError(`${file.name} is not a valid image.`);
        continue;
      }

      if (file.size > 8 * 1024 * 1024) {
        setError(`${file.name} exceeds the 8 MB limit.`);
        continue;
      }

      accepted.push({
        url: URL.createObjectURL(file),
        file,
      });
    }

    if (accepted.length) {
      setImages((previous) => [...previous, ...accepted]);
      setError("");
    }
  };

  const removeImage = (index: number) => {
    setImages((previous) => {
      const image = previous[index];

      if (image?.file) {
        URL.revokeObjectURL(image.url);
      }

      return previous.filter((_, current) => current !== index);
    });
  };

  // =========================================
  // STORAGE CLEANUP
  // =========================================

  const cleanupImages = async (urls: string[]) => {
    const paths = [
      ...new Set(
        urls
          .map(getStoragePath)
          .filter((path): path is string => Boolean(path))
      ),
    ];

    if (!paths.length) return;

    const { error: cleanupError } = await supabase.storage
      .from("kit-archive-images")
      .remove(paths);

    if (cleanupError) {
      console.warn("Kit image cleanup failed:", cleanupError.message);
    }
  };

  // =========================================
  // SAVE KIT
  // =========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    if (!form.club_name.trim()) {
      setError("Select a club first.");
      return;
    }

    if (images.length === 0) {
      setError("Upload at least one kit image.");
      return;
    }

    setSaving(true);
    setError("");

    const oldKit =
      editingId === null
        ? null
        : kits.find((kit) => kit.id === editingId) ?? null;

    const uploadedUrls: string[] = [];
    const finalUrls: string[] = [];

    try {
      for (let index = 0; index < images.length; index += 1) {
        const image = images[index];

        if (!image.file) {
          finalUrls.push(image.url);
          continue;
        }

        const extension =
          image.file.name.split(".").pop()?.toLowerCase() || "jpg";

        const path = `kits/${Date.now()}-${index}-${Math.random()
          .toString(36)
          .slice(2)}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("kit-archive-images")
          .upload(path, image.file, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.file.type,
          });

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }

        const { data } = supabase.storage
          .from("kit-archive-images")
          .getPublicUrl(path);

        uploadedUrls.push(data.publicUrl);
        finalUrls.push(data.publicUrl);
      }

      const payload = {
        league: form.league,
        season: form.season,
        club_name: form.club_name.trim(),
        kit_type: form.kit_type,
        images: finalUrls,
        status: form.status,
        updated_at: new Date().toISOString(),
      };

      const result =
        editingId === null
          ? await supabase.from("kit_archive").insert(payload)
          : await supabase
              .from("kit_archive")
              .update(payload)
              .eq("id", editingId);

      if (result.error) {
        throw new Error(result.error.message);
      }

      if (oldKit) {
        const removedUrls = (oldKit.images ?? []).filter(
          (url) => !finalUrls.includes(url)
        );

        await cleanupImages(removedUrls);
      }

      images.forEach((image) => {
        if (image.file) {
          URL.revokeObjectURL(image.url);
        }
      });

      setFormOpen(false);
      setImages([]);
      setEditingId(null);
      setForm(EMPTY_FORM);

      await loadKits();
    } catch (saveError) {
      await cleanupImages(uploadedUrls);

      setError(
        saveError instanceof Error
          ? saveError.message
          : "An unexpected error occurred."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // DELETE KIT
  // =========================================

  const deleteKit = async (kit: KitRecord) => {
    if (
      !window.confirm(
        `Delete ${kit.club_name} ${kit.season} ${kit.kit_type}?`
      )
    ) {
      return;
    }

    setError("");

    const { error: deleteError } = await supabase
      .from("kit_archive")
      .delete()
      .eq("id", kit.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    await cleanupImages(kit.images ?? []);
    await loadKits();
  };

  // =========================================
  // UI
  // =========================================

  return (
    <div className="ka-page">
      <div className="ka-heading">
        <div>
          <span className="ka-eyebrow">RAZZI SHOP / FOOTBALL HISTORY</span>
          <h2>
            <Archive size={25} /> Kit Archive
          </h2>
          <p>
            Historical football shirts from Europe's five major leagues.
          </p>
        </div>

        {!formOpen && (
          <button className="ka-primary" type="button" onClick={openNew}>
            <Plus size={17} /> Add kit
          </button>
        )}
      </div>

      <div className="ka-stats">
        <article>
          <strong>{kits.length}</strong>
          <span>Total kits</span>
        </article>

        <article>
          <strong>
            {kits.filter((kit) => kit.status === "published").length}
          </strong>
          <span>Published</span>
        </article>

        <article>
          <strong>
            {kits.filter((kit) => kit.status === "draft").length}
          </strong>
          <span>Drafts</span>
        </article>

        <article>
          <strong>{new Set(kits.map((kit) => kit.season)).size}</strong>
          <span>Seasons</span>
        </article>
      </div>

      {error && <div className="ka-error">{error}</div>}

      {formOpen ? (
        <form className="ka-form" onSubmit={handleSubmit}>
          <div className="ka-form-heading">
            <div>
              <span className="ka-eyebrow">
                {editingId ? "EDIT ARCHIVE ITEM" : "NEW ARCHIVE ITEM"}
              </span>

              <h3>{editingId ? "Edit kit" : "Add a kit"}</h3>
            </div>

            <button
              className="ka-icon-button"
              type="button"
              onClick={resetForm}
              disabled={saving}
            >
              <X size={19} />
            </button>
          </div>

          <div className="ka-fields">
            <label>
              League
              <select
                value={form.league}
                disabled={saving}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    league: event.target.value,
                    club_name: "",
                  }))
                }
              >
                {LEAGUES.map((league) => (
                  <option key={league} value={league}>
                    {league}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Season
              <select
                value={form.season}
                disabled={saving}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    season: event.target.value,
                    club_name: "",
                  }))
                }
              >
                {SEASONS.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Club
              {loadingClubs ? (
                <select disabled value="">
                  <option value="">Loading clubs...</option>
                </select>
              ) : clubs.length > 0 ? (
                <select
                  value={form.club_name}
                  disabled={saving}
                  required
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      club_name: event.target.value,
                    }))
                  }
                >
                  <option value="">Choose a club</option>

                  {clubs.map((club) => (
                    <option key={club.id} value={club.club_name}>
                      {club.club_name}
                    </option>
                  ))}

                  {form.club_name &&
                    !clubs.some(
                      (club) => club.club_name === form.club_name
                    ) && (
                      <option value={form.club_name}>
                        {form.club_name} (existing kit)
                      </option>
                    )}
                </select>
              ) : (
                <input
                  value={form.club_name}
                  disabled={saving}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      club_name: event.target.value,
                    }))
                  }
                  placeholder="Enter club name"
                  maxLength={100}
                  required
                />
              )}
            </label>

            <label>
              Kit type
              <select
                value={form.kit_type}
                disabled={saving}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    kit_type: event.target.value as KitType,
                  }))
                }
              >
                <option value="Home">Home</option>
                <option value="Away">Away</option>
                <option value="Third">Third</option>
              </select>
            </label>

            <label>
              Visibility
              <select
                value={form.status}
                disabled={saving}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    status: event.target.value as KitStatus,
                  }))
                }
              >
                <option value="draft">Draft — hidden</option>
                <option value="published">Published</option>
              </select>
            </label>
          </div>

          {clubsError && (
            <div className="ka-error">
              Could not load clubs: {clubsError}
            </div>
          )}

          {!loadingClubs && !clubsError && clubs.length === 0 && (
            <div className="ka-empty">
              <Archive size={22} />
              <strong>No clubs registered for this season yet.</strong>
              <span>
                You can enter a club name manually for now. The historical
                club list will appear here once it is added to the database.
              </span>
            </div>
          )}

          <div className="ka-upload-area">
            <div className="ka-upload-title">
              <div>
                <strong>Kit photos</strong>
                <span>
                  Front, back, sides, details — up to 8 images, 8 MB each.
                </span>
              </div>

              <label className="ka-upload-button">
                <Upload size={16} /> Upload images

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={saving || images.length >= 8}
                  onChange={handleImageChange}
                />
              </label>
            </div>

            {images.length > 0 ? (
              <div className="ka-image-grid">
                {images.map((image, index) => (
                  <div
                    className="ka-image-item"
                    key={`${image.url}-${index}`}
                  >
                    <img
                      src={image.url}
                      alt={`${form.club_name} kit ${index + 1}`}
                    />

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label="Remove image"
                      disabled={saving}
                    >
                      <X size={15} />
                    </button>

                    <small>Image {index + 1}</small>
                  </div>
                ))}
              </div>
            ) : (
              <div className="ka-upload-empty">
                <ImageIcon size={27} />
                <span>No images selected</span>
              </div>
            )}
          </div>

          <div className="ka-form-actions">
            <button
              className="ka-secondary"
              type="button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              className="ka-primary"
              type="submit"
              disabled={saving || loadingClubs}
            >
              {saving ? (
                <>
                  <RefreshCw className="ka-spin" size={16} /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} /> Save kit
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="ka-toolbar">
            <div className="ka-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search club, league or season..."
              />
            </div>

            <select
              value={leagueFilter}
              onChange={(event) => setLeagueFilter(event.target.value)}
            >
              <option value="All">All leagues</option>

              {LEAGUES.map((league) => (
                <option key={league} value={league}>
                  {league}
                </option>
              ))}
            </select>

            <select
              value={seasonFilter}
              onChange={(event) => setSeasonFilter(event.target.value)}
            >
              <option value="All">All seasons</option>

              {SEASONS.map((season) => (
                <option key={season} value={season}>
                  {season}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All visibility</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="ka-results-heading">
            <strong>{filteredKits.length} KITS</strong>

            <button
              type="button"
              onClick={() => void loadKits()}
              disabled={loading}
            >
              <RefreshCw
                size={15}
                className={loading ? "ka-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="ka-empty">Loading kit archive...</div>
          ) : filteredKits.length === 0 ? (
            <div className="ka-empty">
              <Archive size={30} />
              <strong>No kits found</strong>
              <span>
                Add your first historical kit to start the archive.
              </span>
            </div>
          ) : (
            <div className="ka-grid">
              {filteredKits.map((kit) => (
                <article className="ka-card" key={kit.id}>
                  <div className="ka-card-image">
                    {kit.images?.[0] ? (
                      <img
                        src={kit.images[0]}
                        alt={`${kit.club_name} ${kit.kit_type}`}
                      />
                    ) : (
                      <ImageIcon size={35} />
                    )}

                    <span className={`ka-status ${kit.status}`}>
                      {kit.status === "published" ? (
                        <>
                          <Eye size={12} /> Published
                        </>
                      ) : (
                        <>
                          <EyeOff size={12} /> Draft
                        </>
                      )}
                    </span>

                    <span className="ka-photo-count">
                      {kit.images?.length ?? 0} photos
                    </span>
                  </div>

                  <div className="ka-card-body">
                    <span className="ka-league">{kit.league}</span>

                    <h3>{kit.club_name}</h3>

                    <div className="ka-meta">
                      <span>{kit.season}</span>
                      <span>{kit.kit_type}</span>
                    </div>

                    {kit.images?.length > 1 && (
                      <div className="ka-thumbnails">
                        {kit.images.slice(1, 5).map((url, index) => (
                          <img
                            src={url}
                            key={url}
                            alt={`Kit angle ${index + 2}`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="ka-card-actions">
                      <button
                        type="button"
                        onClick={() => openEdit(kit)}
                      >
                        <Pencil size={14} /> Edit
                      </button>

                      <button
                        type="button"
                        className="ka-delete"
                        onClick={() => void deleteKit(kit)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

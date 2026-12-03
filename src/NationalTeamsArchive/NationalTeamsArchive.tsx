import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  Archive, Plus, Search, Pencil, Trash2, X, Upload, Image as ImageIcon,
  RefreshCw, CheckCircle2, Eye, EyeOff
} from "lucide-react";
import { supabase } from "../supabase";
import "./NationalTeamsArchive.css";

type KitType = "Home" | "Away" | "Third";
type KitStatus = "draft" | "published";
type Team = { id: number; team_name: string; confederation: string | null };
type RecordItem = {
  id: number; team_name: string; season: string; kit_type: KitType;
  images: string[]; status: KitStatus; created_at: string;
};
type ImageItem = { url: string; file?: File };

const SEASONS = Array.from({ length: 18 }, (_, i) => {
  const start = 2008 + i;
  return `${start}/${String(start + 1).slice(-2)}`;
});
const EMPTY = { team_name: "", season: "2025/26", kit_type: "Home" as KitType, status: "draft" as KitStatus };

function storagePath(url: string) {
  const marker = "/storage/v1/object/public/national-team-kit-images/";
  try {
    const i = url.indexOf(marker);
    return i < 0 ? null : decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
  } catch { return null; }
}

export default function NationalTeamsArchive() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [confederation, setConfederation] = useState("All");
  const [seasonFilter, setSeasonFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState<ImageItem[]>([]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const [teamResult, recordResult] = await Promise.all([
      supabase.from("national_teams_archive_teams").select("id,team_name,confederation").order("team_name"),
      supabase.from("national_teams_archive").select("*").order("season", { ascending: false }).order("team_name")
    ]);
    if (teamResult.error) setError(teamResult.error.message);
    else setTeams((teamResult.data ?? []) as Team[]);
    if (recordResult.error) setError(recordResult.error.message);
    else setRecords((recordResult.data ?? []) as RecordItem[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(r => {
      const team = teams.find(t => t.team_name === r.team_name);
      return (!q || `${r.team_name} ${r.season} ${r.kit_type}`.toLowerCase().includes(q))
        && (confederation === "All" || team?.confederation === confederation)
        && (seasonFilter === "All" || r.season === seasonFilter)
        && (statusFilter === "All" || r.status === statusFilter);
    });
  }, [records, teams, search, confederation, seasonFilter, statusFilter]);

  const clearForm = () => {
    images.forEach(i => { if (i.file) URL.revokeObjectURL(i.url); });
    setImages([]); setForm(EMPTY); setEditingId(null); setFormOpen(false); setError("");
  };

  const openNew = () => { clearForm(); setFormOpen(true); };
  const openEdit = (r: RecordItem) => {
    images.forEach(i => { if (i.file) URL.revokeObjectURL(i.url); });
    setEditingId(r.id);
    setForm({ team_name: r.team_name, season: r.season, kit_type: r.kit_type, status: r.status });
    setImages((r.images ?? []).map(url => ({ url })));
    setError(""); setFormOpen(true);
  };

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []); event.target.value = "";
    const room = 8 - images.length;
    if (room <= 0) { setError("Maximum 8 photos per kit."); return; }
    const accepted: ImageItem[] = [];
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith("image/")) { setError(`${file.name} is not an image.`); continue; }
      if (file.size > 8 * 1024 * 1024) { setError(`${file.name} exceeds 8 MB.`); continue; }
      accepted.push({ url: URL.createObjectURL(file), file });
    }
    if (accepted.length) { setImages(prev => [...prev, ...accepted]); setError(""); }
  };

  const removeImage = (index: number) => setImages(prev => {
    if (prev[index]?.file) URL.revokeObjectURL(prev[index].url);
    return prev.filter((_, i) => i !== index);
  });

  const cleanup = async (urls: string[]) => {
    const paths = [...new Set(urls.map(storagePath).filter((p): p is string => !!p))];
    if (paths.length) {
      const { error: e } = await supabase.storage.from("national-team-kit-images").remove(paths);
      if (e) console.warn("National team image cleanup:", e.message);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!form.team_name) { setError("Choose a national team."); return; }
    if (!images.length) { setError("Add at least one kit photo."); return; }
    setSaving(true); setError("");
    const old = editingId === null ? null : records.find(r => r.id === editingId) ?? null;
    const uploaded: string[] = [];
    try {
      const urls: string[] = [];
      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        if (!item.file) { urls.push(item.url); continue; }
        const ext = item.file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `national-teams/${Date.now()}-${i}-${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("national-team-kit-images")
          .upload(path, item.file, { cacheControl: "3600", upsert: false, contentType: item.file.type });
        if (uploadError) throw new Error(uploadError.message);
        const { data } = supabase.storage.from("national-team-kit-images").getPublicUrl(path);
        uploaded.push(data.publicUrl); urls.push(data.publicUrl);
      }
      const payload = { ...form, images: urls, updated_at: new Date().toISOString() };
      const result = editingId === null
        ? await supabase.from("national_teams_archive").insert(payload)
        : await supabase.from("national_teams_archive").update(payload).eq("id", editingId);
      if (result.error) throw new Error(result.error.message);
      if (old) await cleanup((old.images ?? []).filter(url => !urls.includes(url)));
      images.forEach(i => { if (i.file) URL.revokeObjectURL(i.url); });
      setImages([]); setForm(EMPTY); setEditingId(null); setFormOpen(false);
      await load();
    } catch (e) {
      await cleanup(uploaded);
      setError(e instanceof Error ? e.message : "Could not save this kit.");
    } finally { setSaving(false); }
  };

  const removeRecord = async (r: RecordItem) => {
    if (!window.confirm(`Delete ${r.team_name} ${r.season} ${r.kit_type}?`)) return;
    const { error: e } = await supabase.from("national_teams_archive").delete().eq("id", r.id);
    if (e) { setError(e.message); return; }
    await cleanup(r.images ?? []); await load();
  };

  return <section className="nta-page">
    <header className="nta-heading">
      <div><span className="nta-eyebrow">RAZZI SHOP / INTERNATIONAL FOOTBALL</span>
        <h2><Archive size={25}/> National Teams Archive</h2>
        <p>Historical national-team shirts from all 211 FIFA member associations.</p>
      </div>
      {!formOpen && <button className="nta-primary" onClick={openNew}><Plus size={17}/> Add national kit</button>}
    </header>

    <div className="nta-stats">
      <article><strong>{teams.length}</strong><span>FIFA teams</span></article>
      <article><strong>{records.length}</strong><span>Total kits</span></article>
      <article><strong>{records.filter(r => r.status === "published").length}</strong><span>Published</span></article>
      <article><strong>{records.filter(r => r.status === "draft").length}</strong><span>Drafts</span></article>
    </div>

    {error && <div className="nta-error">{error}</div>}

    {formOpen ? <form className="nta-form" onSubmit={save}>
      <div className="nta-form-heading"><div><span className="nta-eyebrow">{editingId ? "EDIT NATIONAL KIT" : "NEW NATIONAL KIT"}</span>
        <h3>{editingId ? "Edit kit" : "Add a national kit"}</h3></div>
        <button type="button" className="nta-icon" onClick={clearForm} disabled={saving}><X size={19}/></button>
      </div>
      <div className="nta-fields">
        <label>National team<select required value={form.team_name} disabled={saving} onChange={e => setForm(p => ({...p, team_name:e.target.value}))}>
          <option value="">Choose a FIFA national team</option>
          {teams.map(t => <option key={t.id} value={t.team_name}>{t.team_name}{t.confederation ? ` — ${t.confederation}` : ""}</option>)}
        </select></label>
        <label>Season / year<select value={form.season} disabled={saving} onChange={e => setForm(p => ({...p, season:e.target.value}))}>
          {SEASONS.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>Kit type<select value={form.kit_type} disabled={saving} onChange={e => setForm(p => ({...p, kit_type:e.target.value as KitType}))}>
          <option>Home</option><option>Away</option><option>Third</option>
        </select></label>
        <label>Visibility<select value={form.status} disabled={saving} onChange={e => setForm(p => ({...p, status:e.target.value as KitStatus}))}>
          <option value="draft">Draft — hidden</option><option value="published">Published</option>
        </select></label>
      </div>
      <div className="nta-upload">
        <div className="nta-upload-title"><div><strong>Kit photos</strong><span>Front, back, sides and details — up to 8 images, 8 MB each.</span></div>
          <label className="nta-upload-button"><Upload size={16}/> Upload photos<input type="file" accept="image/*" multiple disabled={saving || images.length >= 8} onChange={addFiles}/></label>
        </div>
        {images.length ? <div className="nta-image-grid">{images.map((im,i) => <div className="nta-image" key={`${im.url}-${i}`}>
          <img src={im.url} alt={`${form.team_name} ${form.kit_type} ${i+1}`}/>
          <button type="button" onClick={() => removeImage(i)} disabled={saving}><X size={14}/></button><small>Photo {i+1}</small>
        </div>)}</div> : <div className="nta-empty"><ImageIcon size={26}/> No images selected</div>}
      </div>
      <div className="nta-actions"><button type="button" className="nta-secondary" onClick={clearForm} disabled={saving}>Cancel</button>
        <button className="nta-primary" type="submit" disabled={saving || !teams.length}>{saving ? <><RefreshCw className="nta-spin" size={16}/> Saving...</> : <><CheckCircle2 size={16}/> Save national kit</>}</button>
      </div>
    </form> : <>
      <div className="nta-toolbar"><div className="nta-search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search team, season or kit type..."/></div>
        <select value={confederation} onChange={e => setConfederation(e.target.value)}><option>All</option>{["AFC","CAF","CONCACAF","CONMEBOL","OFC","UEFA"].map(c => <option key={c}>{c}</option>)}</select>
        <select value={seasonFilter} onChange={e => setSeasonFilter(e.target.value)}><option value="All">All years</option>{SEASONS.map(s => <option key={s}>{s}</option>)}</select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="All">All visibility</option><option value="published">Published</option><option value="draft">Draft</option></select>
      </div>
      <div className="nta-results"><strong>{filtered.length} NATIONAL KITS</strong><button onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "nta-spin" : ""}/> Refresh</button></div>
      {loading ? <div className="nta-empty">Loading national teams...</div> : !filtered.length ? <div className="nta-empty"><Archive size={30}/><strong>No national kits found</strong><span>Import the FIFA team list, then add the first kit.</span></div> :
        <div className="nta-grid">{filtered.map(r => <article className="nta-card" key={r.id}>
          <div className="nta-card-image">{r.images?.[0] ? <img src={r.images[0]} alt={`${r.team_name} ${r.kit_type}`}/> : <ImageIcon size={34}/>}
            <span className={`nta-status ${r.status}`}>{r.status === "published" ? <><Eye size={12}/> Published</> : <><EyeOff size={12}/> Draft</>}</span>
            <span className="nta-count">{r.images?.length ?? 0} photos</span>
          </div>
          <div className="nta-card-body"><span className="nta-conf">{teams.find(t => t.team_name === r.team_name)?.confederation ?? "FIFA"}</span><h3>{r.team_name}</h3>
            <div className="nta-meta"><span>{r.season}</span><span>{r.kit_type}</span></div>
            {r.images?.length > 1 && <div className="nta-thumbs">{r.images.slice(1,5).map((url,i) => <img src={url} key={url} alt={`View ${i+2}`}/>)}</div>}
            <div className="nta-card-actions"><button onClick={() => openEdit(r)}><Pencil size={14}/> Edit</button><button className="nta-delete" onClick={() => void removeRecord(r)}><Trash2 size={14}/> Delete</button></div>
          </div>
        </article>)}</div>}
    </>}
  </section>;
}

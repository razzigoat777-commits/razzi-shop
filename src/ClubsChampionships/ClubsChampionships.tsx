
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  Trophy,
  Shield,
  RefreshCw,
  Eye,
  EyeOff,
  Flag,
  Download,
} from "lucide-react";
import { supabase } from "../supabase";
import "./ClubsChampionships.css";

type LeagueKind = "league" | "cup" | "national_teams";

type League = {
  id: number;
  name: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
  kind: LeagueKind;
};

type Club = {
  id: number;
  league_id: number;
  name: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
};

type ExternalTeam = {
  strTeam?: string;
  strBadge?: string | null;
  strLogo?: string | null;
};

type ImportGroupResult = {
  id: string;
  name: string;
  teams: ExternalTeam[];
  error: string | null;
};

type ImportFunctionResponse = {
  results?: ImportGroupResult[];
  error?: string;
};

const kindLabels: Record<LeagueKind, string> = {
  league: "LEAGUES",
  cup: "CUPS",
  national_teams: "NATIONAL TEAMS",
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;

  if (typeof error === "object" && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (message) return String(message);

    try {
      return JSON.stringify(error);
    } catch {
      return "Unknown error.";
    }
  }

  return "Unknown error.";
};

const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export default function ClubsChampionships() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);

  const [leagueName, setLeagueName] = useState("");
  const [leagueLogo, setLeagueLogo] = useState<File | null>(null);
  const [leagueKind, setLeagueKind] = useState<LeagueKind>("league");

  const [clubName, setClubName] = useState("");
  const [clubLogo, setClubLogo] = useState<File | null>(null);

  const [editingLeague, setEditingLeague] = useState<number | null>(null);
  const [editingClub, setEditingClub] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [leagueResult, clubResult] = await Promise.all([
        supabase.from("shop_leagues").select("*").order("sort_order"),
        supabase.from("shop_clubs").select("*").order("sort_order"),
      ]);

      if (leagueResult.error) throw leagueResult.error;
      if (clubResult.error) throw clubResult.error;

      const loadedLeagues = (leagueResult.data ?? []) as League[];

      setLeagues(loadedLeagues);
      setClubs((clubResult.data ?? []) as Club[]);

      setSelectedLeague((current) => {
        if (
          current === null ||
          !loadedLeagues.some((league) => league.id === current)
        ) {
          return loadedLeagues[0]?.id ?? null;
        }

        return current;
      });
    } catch (loadError) {
      setError(`Could not load data: ${getErrorMessage(loadError)}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const uploadImage = async (file: File, folder: string) => {
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
    const path = `${folder}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, {
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    return supabase.storage.from("product-images").getPublicUrl(path)
      .data.publicUrl;
  };

  const validateLogo = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Logo must be smaller than 5 MB.");
      return false;
    }

    setError("");
    return true;
  };

  const handleLeagueLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    if (validateLogo(file)) {
      setLeagueLogo(file);
    } else {
      event.target.value = "";
    }
  };

  const handleClubLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    if (validateLogo(file)) {
      setClubLogo(file);
    } else {
      event.target.value = "";
    }
  };

  const resetLeagueForm = () => {
    setLeagueName("");
    setLeagueLogo(null);
    setLeagueKind("league");
    setEditingLeague(null);

    const input = document.getElementById(
      "league-logo-input"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  };

  const resetClubForm = () => {
    setClubName("");
    setClubLogo(null);
    setEditingClub(null);

    const input = document.getElementById(
      "club-logo-input"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  };

  const importAllLogos = async () => {
    if (leagues.length === 0) {
      setError("There are no competitions to update.");
      return;
    }

    setImporting(true);
    setError("");
    setNotice("");

    let clubLogosUpdated = 0;
    let groupsChecked = 0;
    let clubsMatched = 0;
    let alreadyHadLogo = 0;
    let matchedWithoutLogo = 0;
    let updateFailures = 0;

    const failedGroups: string[] = [];

    try {
      const { data: latestClubs, error: clubsError } = await supabase
        .from("shop_clubs")
        .select("*");

      if (clubsError) throw clubsError;

      const currentClubs = (latestClubs ?? []) as Club[];

      const leaguesNeedingLogos = leagues.filter((league) =>
        currentClubs.some(
          (club) =>
            club.league_id === league.id &&
            (!club.logo_url || !club.logo_url.trim())
        )
      );

      if (leaguesNeedingLogos.length === 0) {
        setNotice(
          "All existing clubs already have a logo URL. No new logos were needed."
        );
        return;
      }

      const batches: League[][] = [];

      for (let i = 0; i < leaguesNeedingLogos.length; i += 4) {
        batches.push(leaguesNeedingLogos.slice(i, i + 4));
      }

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        if (batchIndex > 0) {
          await wait(12000);
        }

        const batch = batches[batchIndex];

        const { data, error: functionError } =
          await supabase.functions.invoke<ImportFunctionResponse>(
            "import-football-logos",
            {
              body: {
                leagues: batch.map((league) => ({
                  id: String(league.id),
                  name: league.name,
                })),
              },
            }
          );

        if (functionError) {
          failedGroups.push(
            `Batch ${batchIndex + 1}: ${getErrorMessage(functionError)}`
          );
          continue;
        }

        if (!data) {
          failedGroups.push(
            `Batch ${batchIndex + 1}: Empty response from Edge Function.`
          );
          continue;
        }

        if (data.error) {
          failedGroups.push(`Batch ${batchIndex + 1}: ${data.error}`);
          continue;
        }

        const results = data.results ?? [];

        for (const group of results) {
          const leagueId = Number(group.id);

          if (group.error) {
            failedGroups.push(`${group.name}: ${group.error}`);
            continue;
          }

          const externalTeams = group.teams ?? [];

          if (externalTeams.length === 0) {
            failedGroups.push(
              `${group.name}: No teams returned by TheSportsDB.`
            );
            continue;
          }

          groupsChecked++;

          const leagueClubs = currentClubs.filter(
            (club) => club.league_id === leagueId
          );

          for (const externalTeam of externalTeams) {
            const externalName = externalTeam.strTeam?.trim();
            const logoUrl =
              externalTeam.strBadge?.trim() ||
              externalTeam.strLogo?.trim();

            if (!externalName) continue;

            const normalizedExternal = normalizeName(externalName);

            const existingClub = leagueClubs.find(
              (club) => normalizeName(club.name) === normalizedExternal
            );

            if (!existingClub) continue;

            clubsMatched++;

            if (existingClub.logo_url?.trim()) {
              alreadyHadLogo++;
              continue;
            }

            if (!logoUrl) {
              matchedWithoutLogo++;
              continue;
            }

            const { data: updatedClub, error: updateError } = await supabase
              .from("shop_clubs")
              .update({ logo_url: logoUrl })
              .eq("id", existingClub.id)
              .select("id")
              .maybeSingle();

            if (updateError || !updatedClub) {
              updateFailures++;

              failedGroups.push(
                `${group.name} / ${existingClub.name}: ${
                  updateError?.message || "Database did not confirm the update."
                }`
              );

              continue;
            }

            existingClub.logo_url = logoUrl;
            clubLogosUpdated++;
          }
        }
      }

      await loadData();

      const summary =
        `Import finished. ${clubLogosUpdated} new club logos saved. ` +
        `${clubsMatched} existing clubs matched. ` +
        `${groupsChecked}/${leaguesNeedingLogos.length} competitions checked. ` +
        `${alreadyHadLogo} already had logos. ` +
        `${matchedWithoutLogo} matched without an available logo. ` +
        `${updateFailures} save failures.`;

      if (clubLogosUpdated > 0) {
        setNotice(
          summary +
            (failedGroups.length > 0
              ? ` Some competitions need attention: ${failedGroups.join(" | ")}`
              : "")
        );
      } else {
        setError(
          summary +
            (failedGroups.length > 0
              ? ` Details: ${failedGroups.join(" | ")}`
              : " No new logo URLs were available to save.")
        );
      }
    } catch (importError) {
      console.error("IMPORT ALL LOGOS ERROR:", importError);
      setError(`Logo import failed: ${getErrorMessage(importError)}`);
    } finally {
      setImporting(false);
    }
  };

  const saveLeague = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = leagueName.trim();
    if (!name) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      let logoUrl: string | undefined;

      if (leagueLogo) {
        logoUrl = await uploadImage(leagueLogo, "leagues");
      }

      const leagueData: {
        name: string;
        kind: LeagueKind;
        logo_url?: string;
        sort_order?: number;
      } = {
        name,
        kind: leagueKind,
      };

      if (logoUrl) leagueData.logo_url = logoUrl;

      if (editingLeague === null) {
        leagueData.sort_order = leagues.length;

        const { error: insertError } = await supabase
          .from("shop_leagues")
          .insert(leagueData);

        if (insertError) throw insertError;
      } else {
        const { error: updateError } = await supabase
          .from("shop_leagues")
          .update(leagueData)
          .eq("id", editingLeague);

        if (updateError) throw updateError;
      }

      resetLeagueForm();
      await loadData();
    } catch (saveError) {
      setError(`Could not save championship: ${getErrorMessage(saveError)}`);
    } finally {
      setSaving(false);
    }
  };

  const editLeague = (league: League) => {
    setLeagueName(league.name);
    setLeagueLogo(null);
    setLeagueKind(league.kind || "league");
    setEditingLeague(league.id);
  };

  const deleteLeague = async (id: number) => {
    if (!window.confirm("Delete this championship and all its clubs?")) return;

    const { error: deleteError } = await supabase
      .from("shop_leagues")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      if (selectedLeague === id) setSelectedLeague(null);
      await loadData();
    }
  };

  const toggleLeague = async (league: League) => {
    const { error: updateError } = await supabase
      .from("shop_leagues")
      .update({ is_active: !league.is_active })
      .eq("id", league.id);

    if (updateError) setError(updateError.message);
    else await loadData();
  };

  const saveClub = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedLeague || !clubName.trim()) {
      setError("Choose a championship and enter the team name.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      let logoUrl: string | undefined;

      if (clubLogo) {
        logoUrl = await uploadImage(clubLogo, "clubs");
      }

      const clubData: {
        name: string;
        league_id: number;
        logo_url?: string;
        sort_order?: number;
      } = {
        name: clubName.trim(),
        league_id: selectedLeague,
      };

      if (logoUrl) clubData.logo_url = logoUrl;

      if (editingClub === null) {
        clubData.sort_order = clubs.filter(
          (club) => club.league_id === selectedLeague
        ).length;

        const { error: insertError } = await supabase
          .from("shop_clubs")
          .insert(clubData);

        if (insertError) throw insertError;
      } else {
        const { error: updateError } = await supabase
          .from("shop_clubs")
          .update(clubData)
          .eq("id", editingClub);

        if (updateError) throw updateError;
      }

      resetClubForm();
      await loadData();
    } catch (saveError) {
      setError(`Could not save team: ${getErrorMessage(saveError)}`);
    } finally {
      setSaving(false);
    }
  };

  const editClub = (club: Club) => {
    setSelectedLeague(club.league_id);
    setClubName(club.name);
    setClubLogo(null);
    setEditingClub(club.id);
  };

  const deleteClub = async (id: number) => {
    if (!window.confirm("Delete this team?")) return;

    const { error: deleteError } = await supabase
      .from("shop_clubs")
      .delete()
      .eq("id", id);

    if (deleteError) setError(deleteError.message);
    else await loadData();
  };

  const toggleClub = async (club: Club) => {
    const { error: updateError } = await supabase
      .from("shop_clubs")
      .update({ is_active: !club.is_active })
      .eq("id", club.id);

    if (updateError) setError(updateError.message);
    else await loadData();
  };

  const selectedLeagueData = leagues.find(
    (league) => league.id === selectedLeague
  );

  const visibleClubs = clubs.filter(
    (club) => club.league_id === selectedLeague
  );

  const selectedKind = selectedLeagueData?.kind || "league";

  const teamLabel =
    selectedKind === "national_teams" ? "COUNTRIES" : "CLUBS & TEAMS";

  return (
    <section className="clubs-admin">
      <div className="clubs-admin-heading">
        <div>
          <p className="clubs-admin-eyebrow">STORE CATEGORIES</p>
          <h2>
            FOOTBALL <span>COLLECTION.</span>
          </h2>
          <p>Manage leagues, cups, national teams, clubs and logos.</p>
        </div>

        <div className="clubs-admin-heading-icon">
          <Trophy size={27} />
        </div>
      </div>

      {error && <div className="clubs-admin-error">{error}</div>}

      {notice && (
        <div className="clubs-admin-notice">{notice}</div>
      )}

      <div className="clubs-admin-columns">
        <div className="clubs-admin-panel">
          <div className="clubs-admin-panel-title">
            <Trophy size={19} />
            <h3>LEAGUES / CUPS / NATIONAL TEAMS</h3>
            <span>{leagues.length}</span>
          </div>

          <form className="clubs-admin-form" onSubmit={saveLeague}>
            <select
              className="clubs-admin-kind-select"
              value={leagueKind}
              onChange={(event) =>
                setLeagueKind(event.target.value as LeagueKind)
              }
              style={{
                width: "100%",
                minHeight: 42,
                padding: "0 12px",
                color: "#fff",
                background: "#171717",
                border: "1px solid #333",
                outline: "none",
              }}
            >
              <option value="league">LEAGUE</option>
              <option value="cup">CUP / CHAMPIONSHIP</option>
              <option value="national_teams">NATIONAL TEAMS</option>
            </select>

            <input
              value={leagueName}
              onChange={(event) => setLeagueName(event.target.value)}
              placeholder={
                leagueKind === "national_teams"
                  ? "e.g. National Teams"
                  : leagueKind === "cup"
                    ? "e.g. UEFA Champions League"
                    : "e.g. Premier League"
              }
              required
            />

            <label className="clubs-admin-logo-upload">
              <Upload size={17} />
              {leagueLogo ? "LOGO READY" : "LOGO"}
              <input
                id="league-logo-input"
                type="file"
                accept="image/*"
                onChange={handleLeagueLogoChange}
              />
            </label>

            <button type="submit" disabled={saving}>
              <Plus size={17} />
              {saving
                ? "SAVING..."
                : editingLeague === null
                  ? "ADD"
                  : "SAVE"}
            </button>

            {editingLeague !== null && (
              <button
                type="button"
                className="clubs-admin-cancel"
                onClick={resetLeagueForm}
              >
                CANCEL
              </button>
            )}
          </form>

          <div className="clubs-admin-league-list">
            {loading ? (
              <p className="clubs-admin-muted">Loading...</p>
            ) : leagues.length === 0 ? (
              <p className="clubs-admin-muted">No competitions yet.</p>
            ) : (
              leagues.map((league) => (
                <div
                  className={`clubs-admin-league ${
                    selectedLeague === league.id ? "selected" : ""
                  }`}
                  key={league.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: 84,
                    height: "auto",
                    padding: "10px 12px",
                    gap: 10,
                    boxSizing: "border-box",
                    overflow: "hidden",
                  }}
                >
                  <button
                    type="button"
                    className="clubs-admin-league-select"
                    onClick={() => {
                      setSelectedLeague(league.id);
                      resetClubForm();
                      setNotice("");
                    }}
                    style={{
                      flex: "1 1 0",
                      minWidth: 0,
                      minHeight: 62,
                      height: "auto",
                      display: "grid",
                      gridTemplateColumns: "48px minmax(0, 1fr)",
                      gridTemplateRows: "1fr 1fr",
                      alignItems: "center",
                      columnGap: 12,
                      rowGap: 2,
                      position: "relative",
                      padding: 0,
                      margin: 0,
                      textAlign: "left",
                      overflow: "hidden",
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      className="clubs-admin-league-logo-frame"
                      style={{
                        position: "relative",
                        inset: "auto",
                        gridColumn: "1",
                        gridRow: "1 / span 2",
                        transform: "none",
                        margin: 0,
                        width: 48,
                        height: 48,
                        minWidth: 48,
                        minHeight: 48,
                        maxWidth: 48,
                        maxHeight: 48,
                        flex: "0 0 48px",
                        alignSelf: "center",
                        justifySelf: "center",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        boxSizing: "border-box",
                        borderRadius: 12,
                      }}
                    >
                      {league.logo_url ? (
                        <img
                          src={league.logo_url}
                          alt={league.name}
                          style={{
                            position: "static",
                            display: "block",
                            width: "100%",
                            height: "100%",
                            maxWidth: "100%",
                            maxHeight: "100%",
                            objectFit: "contain",
                            objectPosition: "center",
                            padding: 4,
                            margin: 0,
                            transform: "none",
                            boxSizing: "border-box",
                          }}
                        />
                      ) : league.kind === "national_teams" ? (
                        <Flag size={17} />
                      ) : (
                        <Trophy size={17} />
                      )}
                    </span>

                    <span
                      style={{
                        gridColumn: "2",
                        gridRow: "1",
                        alignSelf: "end",
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {league.name}
                    </span>

                    <small
                      style={{
                        gridColumn: "2",
                        gridRow: "2",
                        alignSelf: "start",
                      }}
                    >
                      {kindLabels[league.kind] || "LEAGUES"} ·{" "}
                      {
                        clubs.filter(
                          (club) => club.league_id === league.id
                        ).length
                      }
                    </small>
                  </button>

                  <button
                    type="button"
                    title={league.is_active ? "Hide" : "Show"}
                    onClick={() => void toggleLeague(league)}
                  >
                    {league.is_active ? (
                      <Eye size={15} />
                    ) : (
                      <EyeOff size={15} />
                    )}
                  </button>

                  <button
                    type="button"
                    title="Edit"
                    onClick={() => editLeague(league)}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    title="Delete"
                    className="danger"
                    onClick={() => void deleteLeague(league.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="clubs-admin-panel">
          <div className="clubs-admin-panel-title">
            {selectedKind === "national_teams" ? (
              <Flag size={19} />
            ) : (
              <Shield size={19} />
            )}

            <h3>{teamLabel}</h3>
            <span>{visibleClubs.length}</span>
          </div>

          {!selectedLeague ? (
            <p className="clubs-admin-muted">
              Add a league, cup or national teams group first.
            </p>
          ) : (
            <>
              <p className="clubs-admin-muted" style={{ marginBottom: 14 }}>
                MANAGING: {selectedLeagueData?.name}
              </p>

              <button
                type="button"
                className="clubs-admin-import"
                onClick={() => void importAllLogos()}
                disabled={importing || saving || loading}
                style={{ marginBottom: 12 }}
              >
                <Download size={17} />
                {importing
                  ? "IMPORTING CLUB LOGOS..."
                  : "IMPORT MISSING CLUB LOGOS"}
              </button>

              <p className="clubs-admin-muted" style={{ marginBottom: 14 }}>
                Imports logos only for existing clubs that are missing them.
                Competitions are processed in small batches. Existing logos
                and club records are preserved.
              </p>

              <form
                className="clubs-admin-form clubs-admin-club-form"
                onSubmit={saveClub}
              >
                <input
                  value={clubName}
                  onChange={(event) => setClubName(event.target.value)}
                  placeholder={
                    selectedKind === "national_teams"
                      ? "Country name, e.g. Morocco"
                      : "Club name, e.g. Real Madrid"
                  }
                  required
                />

                <label className="clubs-admin-logo-upload">
                  <Upload size={17} />
                  {clubLogo ? "LOGO READY" : "LOGO"}
                  <input
                    id="club-logo-input"
                    type="file"
                    accept="image/*"
                    onChange={handleClubLogoChange}
                  />
                </label>

                <button type="submit" disabled={saving}>
                  <Plus size={17} />
                  {saving
                    ? "SAVING..."
                    : editingClub === null
                      ? "ADD TEAM"
                      : "SAVE TEAM"}
                </button>

                {editingClub !== null && (
                  <button
                    type="button"
                    className="clubs-admin-cancel"
                    onClick={resetClubForm}
                  >
                    CANCEL
                  </button>
                )}
              </form>

              <div className="clubs-admin-club-list">
                {visibleClubs.length === 0 ? (
                  <p className="clubs-admin-muted">
                    No teams in this group yet.
                  </p>
                ) : (
                  visibleClubs.map((club) => (
                    <div
                      className="clubs-admin-club"
                      key={club.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        minHeight: 76,
                        height: "auto",
                        padding: "10px 12px",
                        gap: 10,
                        boxSizing: "border-box",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        className="clubs-admin-club-logo-frame"
                        style={{
                          position: "relative",
                          inset: "auto",
                          transform: "none",
                          margin: 0,
                          width: 48,
                          height: 48,
                          minWidth: 48,
                          minHeight: 48,
                          maxWidth: 48,
                          maxHeight: 48,
                          flex: "0 0 48px",
                          alignSelf: "center",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          boxSizing: "border-box",
                          borderRadius: 12,
                        }}
                      >
                        {club.logo_url ? (
                          <img
                            src={club.logo_url}
                            alt={club.name}
                            style={{
                              position: "static",
                              display: "block",
                              width: "100%",
                              height: "100%",
                              maxWidth: "100%",
                              maxHeight: "100%",
                              objectFit: "contain",
                              objectPosition: "center",
                              padding: 4,
                              margin: 0,
                              transform: "none",
                              boxSizing: "border-box",
                            }}
                          />
                        ) : selectedKind === "national_teams" ? (
                          <Flag size={22} />
                        ) : (
                          <Shield size={22} />
                        )}
                      </div>

                      <div
                        className="clubs-admin-club-name"
                        style={{
                          flex: "1 1 0",
                          minWidth: 0,
                          alignSelf: "center",
                        }}
                      >
                        <strong>{club.name}</strong>
                        <small>
                          {club.is_active ? "VISIBLE ON STORE" : "HIDDEN"}
                        </small>
                      </div>

                      <button
                        type="button"
                        title={club.is_active ? "Hide" : "Show"}
                        onClick={() => void toggleClub(club)}
                      >
                        {club.is_active ? (
                          <Eye size={15} />
                        ) : (
                          <EyeOff size={15} />
                        )}
                      </button>

                      <button
                        type="button"
                        title="Edit"
                        onClick={() => editClub(club)}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        title="Delete"
                        className="danger"
                        onClick={() => void deleteClub(club.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        className="clubs-admin-refresh"
        onClick={() => void loadData()}
        disabled={loading}
      >
        <RefreshCw size={16} /> REFRESH DATA
      </button>
    </section>
  );
}

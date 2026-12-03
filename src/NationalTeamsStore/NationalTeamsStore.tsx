
import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Image as ImageIcon, RefreshCw, Search } from "lucide-react";
import { supabase } from "../supabase";
import "./NationalTeamsStore.css";

type KitType = "Home" | "Away" | "Third";

type Team = {
  id: number;
  team_name: string;
  confederation: string | null;
};

type NationalKit = {
  id: number;
  team_name: string;
  season: string;
  kit_type: KitType;
  images: string[];
  status: "published";
  created_at: string;
};

type Props = {
  search?: string;
};

export default function NationalTeamsStore({ search = "" }: Props) {
  const [records, setRecords] = useState<NationalKit[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [seasonFilter, setSeasonFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [teamFilter, setTeamFilter] = useState("All");
  const [selectedImage, setSelectedImage] = useState("");

  const loadArchive = useCallback(async () => {
    const [kitsResult, teamsResult] = await Promise.all([
      supabase
        .from("national_teams_archive")
        .select("id,team_name,season,kit_type,images,status,created_at")
        .eq("status", "published")
        .order("season", { ascending: false })
        .order("team_name", { ascending: true }),

      supabase
        .from("national_teams_archive_teams")
        .select("id,team_name,confederation")
        .order("team_name", { ascending: true }),
    ]);

    if (kitsResult.error) {
      console.error("National teams loading error:", kitsResult.error.message);
      setRecords([]);
    } else {
      const published = (kitsResult.data ?? []).filter(
        (item) => item.status === "published"
      );

      setRecords(
        published.map((item) => ({
          ...item,
          images: Array.isArray(item.images) ? item.images : [],
        })) as NationalKit[]
      );
    }

    if (teamsResult.error) {
      console.error("National teams loading error:", teamsResult.error.message);
    } else {
      setTeams((teamsResult.data ?? []) as Team[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialLoad = async () => {
      setLoading(true);
      await loadArchive();
    };

    void initialLoad();

    const channel = supabase
      .channel("national-teams-store-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "national_teams_archive",
        },
        () => {
          if (mounted) void loadArchive();
        }
      )
      .subscribe();

    const handleFocus = () => {
      if (mounted) void loadArchive();
    };

    const handleArchiveUpdate = () => {
      if (mounted) void loadArchive();
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener(
      "razzi-national-teams-updated",
      handleArchiveUpdate
    );

    return () => {
      mounted = false;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "razzi-national-teams-updated",
        handleArchiveUpdate
      );
      void supabase.removeChannel(channel);
    };
  }, [loadArchive]);

  const seasons = useMemo(
    () => [...new Set(records.map((record) => record.season))].sort().reverse(),
    [records]
  );

  const teamNames = useMemo(
    () => [...new Set(records.map((record) => record.team_name))].sort(),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const team = teams.find(
        (item) => item.team_name === record.team_name
      );

      const searchable = [
        record.team_name,
        record.season,
        record.kit_type,
        team?.confederation ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (seasonFilter === "All" || record.season === seasonFilter) &&
        (typeFilter === "All" || record.kit_type === typeFilter) &&
        (teamFilter === "All" || record.team_name === teamFilter)
      );
    });
  }, [records, teams, search, seasonFilter, typeFilter, teamFilter]);

  const getConfederation = (teamName: string) =>
    teams.find((team) => team.team_name === teamName)?.confederation ?? "FIFA";

  // ما كاين حتى Kit منشور: ما نعرضو حتى حاجة للزبون.
  if (loading || records.length === 0) {
    return null;
  }

  return (
    <section className="nts-page">
      <div className="nts-heading">
        <div>
          <span className="nts-eyebrow">RAZZI SHOP / INTERNATIONAL FOOTBALL</span>
          <h2>
            <Archive size={25} />
            NATIONAL TEAMS ARCHIVE
          </h2>
          <p>
            Discover national-team jerseys from different seasons and
            international competitions.
          </p>
        </div>

        <button
          type="button"
          className="nts-refresh"
          onClick={() => void loadArchive()}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "nts-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="nts-toolbar">
        <label className="nts-search">
          <Search size={17} />
          <input
            value={search}
            readOnly
            placeholder="Search from the main search..."
            aria-label="Main store search"
          />
        </label>

        <select
          value={teamFilter}
          onChange={(event) => setTeamFilter(event.target.value)}
          aria-label="Filter by national team"
        >
          <option value="All">All national teams</option>
          {teamNames.map((team) => (
            <option key={team} value={team}>
              {team}
            </option>
          ))}
        </select>

        <select
          value={seasonFilter}
          onChange={(event) => setSeasonFilter(event.target.value)}
          aria-label="Filter by season"
        >
          <option value="All">All seasons</option>
          {seasons.map((season) => (
            <option key={season} value={season}>
              {season}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          aria-label="Filter by kit type"
        >
          <option value="All">All kit types</option>
          <option value="Home">Home</option>
          <option value="Away">Away</option>
          <option value="Third">Third</option>
        </select>
      </div>

      <div className="nts-results">
        <span>{filteredRecords.length} PUBLISHED NATIONAL KITS</span>
        <span>ONLY PUBLISHED KITS ARE VISIBLE</span>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="nts-empty">
          <Archive size={32} />
          <strong>No matching national kits</strong>
          <span>Try changing your search or filters.</span>
        </div>
      ) : (
        <div className="nts-grid">
          {filteredRecords.map((record) => (
            <article className="nts-card" key={record.id}>
              <div className="nts-card-image">
                {record.images?.[0] ? (
                  <button
                    type="button"
                    className="nts-main-image"
                    onClick={() => setSelectedImage(record.images[0])}
                    aria-label={`View ${record.team_name} ${record.kit_type} image`}
                  >
                    <img
                      src={record.images[0]}
                      alt={`${record.team_name} ${record.kit_type} ${record.season}`}
                      loading="lazy"
                    />
                    <span>VIEW PHOTOS</span>
                  </button>
                ) : (
                  <div className="nts-no-image">
                    <ImageIcon size={35} />
                  </div>
                )}

                <span className="nts-kit-type">{record.kit_type}</span>

                {record.images.length > 1 && (
                  <span className="nts-photo-count">
                    {record.images.length} PHOTOS
                  </span>
                )}
              </div>

              <div className="nts-card-body">
                <span className="nts-confederation">
                  {getConfederation(record.team_name)}
                </span>

                <h3>{record.team_name}</h3>

                <div className="nts-card-meta">
                  <span>{record.season}</span>
                  <span>{record.kit_type} KIT</span>
                </div>

                {record.images.length > 1 && (
                  <div className="nts-thumbnails">
                    {record.images.slice(1, 5).map((url, index) => (
                      <button
                        type="button"
                        key={`${record.id}-${index}`}
                        onClick={() => setSelectedImage(url)}
                        aria-label={`View photo ${index + 2}`}
                      >
                        <img
                          src={url}
                          alt={`${record.team_name} photo ${index + 2}`}
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedImage && (
        <div
          className="nts-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="National kit photo"
          onClick={() => setSelectedImage("")}
        >
          <button
            type="button"
            className="nts-lightbox-close"
            onClick={() => setSelectedImage("")}
            aria-label="Close image"
          >
            ×
          </button>

          <img
            src={selectedImage}
            alt="National team kit"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}

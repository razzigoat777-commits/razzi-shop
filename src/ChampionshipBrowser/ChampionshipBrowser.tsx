
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Trophy, Shield, ChevronRight } from "lucide-react";
import { supabase } from "../supabase";
import "./ChampionshipBrowser.css";

type League = {
  id: number;
  name: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
  category?: string | null;
  type?: string | null;
  competition_type?: string | null;
  kind?: string | null;
};

type Club = {
  id: number;
  league_id: number;
  name: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
};

type Props = {
  selectedClub: string;
  activeCategory: string;
  onClubSelect: (
    club: string,
    clubId?: number | null,
    leagueId?: number | null
  ) => void;
};

function getLeagueShortName(name: string) {
  const value = name.toUpperCase();

  if (value.includes("PREMIER")) return "PL";
  if (value.includes("LALIGA") || value.includes("LA LIGA")) return "LL";
  if (value.includes("SERIE A")) return "SA";
  if (value.includes("BUNDESLIGA")) return "BL";
  if (value.includes("LIGUE 1")) return "L1";
  if (value.includes("EREDIVISIE")) return "ED";
  if (value.includes("PRIMEIRA")) return "PT";
  if (value.includes("SAUDI")) return "RSL";
  if (value.includes("SÜPER") || value.includes("SUPER LIG")) return "SL";
  if (value.includes("EUROPA")) return "UEL";
  if (value.includes("WORLD CUP")) return "WC";
  if (value.includes("AFRICA") || value.includes("NATIONS")) return "AFCON";

  return name.slice(0, 3).toUpperCase();
}

function getSavedType(league: League) {
  return [
    league.category,
    league.type,
    league.competition_type,
    league.kind,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function isNationalCompetition(league: League) {
  const savedType = getSavedType(league);

  return (
    savedType.includes("national_teams") ||
    savedType.includes("national teams") ||
    savedType.includes("national-team") ||
    savedType.includes("national_team")
  );
}

function isCup(league: League) {
  const savedType = getSavedType(league);

  if (
    savedType.includes("cup") ||
    savedType.includes("copa") ||
    savedType.includes("tournament")
  ) {
    return true;
  }

  if (savedType.includes("league")) return false;

  const name = league.name.toLowerCase();

  return (
    name.includes("world cup") ||
    name.includes("africa cup") ||
    name.includes("nations cup") ||
    name.includes("champions league") ||
    name.includes("fa cup") ||
    name.includes("copa") ||
    name.includes("cup")
  );
}

export default function ChampionshipBrowser({
  selectedClub,
  activeCategory,
  onClubSelect,
}: Props) {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [activeLeague, setActiveLeague] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const barRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const dragMoved = useRef(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);
  const activePointer = useRef<number | null>(null);

  const selectedClubRef = useRef(selectedClub);
  const onClubSelectRef = useRef(onClubSelect);

  selectedClubRef.current = selectedClub;
  onClubSelectRef.current = onClubSelect;

  useEffect(() => {
    let mounted = true;
    let requestRunning = false;

    const loadData = async () => {
      if (requestRunning) return;
      requestRunning = true;

      try {
        const [leagueResult, clubResult] = await Promise.all([
          supabase
            .from("shop_leagues")
            .select("*")
            .eq("is_active", true)
            .order("sort_order"),

          supabase
            .from("shop_clubs")
            .select("*")
            .eq("is_active", true)
            .order("sort_order"),
        ]);

        if (!mounted) return;

        if (leagueResult.error) {
          console.error("Leagues loading error:", leagueResult.error.message);
          return;
        }

        if (clubResult.error) {
          console.error("Clubs loading error:", clubResult.error.message);
          return;
        }

        const loadedLeagues = (leagueResult.data ?? []) as League[];
        const loadedClubs = (clubResult.data ?? []) as Club[];

        setLeagues(loadedLeagues);
        setClubs(loadedClubs);

        setActiveLeague((current) => {
          if (
            current !== null &&
            !loadedLeagues.some((league) => league.id === current)
          ) {
            return null;
          }

          return current;
        });

        const currentSelectedClub = selectedClubRef.current;

        if (
          currentSelectedClub &&
          !loadedClubs.some((club) => club.name === currentSelectedClub)
        ) {
          onClubSelectRef.current("", null, null);
        }
      } catch (error) {
        console.error("Championship browser loading error:", error);
      } finally {
        if (mounted) setLoading(false);
        requestRunning = false;
      }
    };

    void loadData();

    const channel = supabase
      .channel("championship-browser-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shop_leagues",
        },
        () => {
          void loadData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shop_clubs",
        },
        () => {
          void loadData();
        }
      )
      .subscribe();

    const handlePageFocus = () => {
      if (document.visibilityState === "visible") {
        void loadData();
      }
    };

    document.addEventListener("visibilitychange", handlePageFocus);

    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", handlePageFocus);
      void supabase.removeChannel(channel);
    };
  }, []);

  const visibleLeagues = leagues.filter((league) => {
    if (activeCategory === "CLUBS") {
      return !isNationalCompetition(league);
    }

    if (activeCategory === "NATIONAL TEAMS") {
      return isNationalCompetition(league);
    }

    if (
      activeCategory === "BASKETBALL" ||
      activeCategory === "SNEAKERS" ||
      activeCategory === "ACCESSORIES"
    ) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    if (
      activeLeague !== null &&
      !visibleLeagues.some((league) => league.id === activeLeague)
    ) {
      setActiveLeague(null);
      onClubSelect("", null, null);
    }
  }, [activeCategory, activeLeague, visibleLeagues, onClubSelect]);

  const visibleClubs = clubs.filter(
    (club) => club.league_id === activeLeague && club.is_active
  );

  const activeLeagueData = visibleLeagues.find(
    (league) => league.id === activeLeague
  );

  const handleCompetitionChange = (competition: League) => {
    if (activeLeague === competition.id) {
      setActiveLeague(null);
      onClubSelect("", null, null);
      return;
    }

    setActiveLeague(competition.id);
    onClubSelect("", null, competition.id);
  };

  // السحب بالماوس من المساحات الفارغة فقط
  // الضغط على بطاقات البطولات يبقى خدام بشكل عادي
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;
    if (!bar) return;

    // اللمس نخليه للمتصفح باش يخدم swipe بشكل طبيعي
    if (event.pointerType !== "mouse") return;

    if (event.button !== 0) return;

    // ما نبدأوش السحب من فوق زر البطولة
    if ((event.target as HTMLElement).closest(".league-card")) return;

    dragging.current = true;
    dragMoved.current = false;
    activePointer.current = event.pointerId;
    startX.current = event.clientX;
    scrollStart.current = bar.scrollLeft;

    bar.classList.add("is-dragging");
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;

    if (
      !bar ||
      !dragging.current ||
      activePointer.current !== event.pointerId
    ) {
      return;
    }

    const distance = event.clientX - startX.current;

    if (Math.abs(distance) > 8) {
      dragMoved.current = true;
      bar.scrollLeft = scrollStart.current - distance;
    }
  };

  const finishDragging = (event: PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;

    if (
      activePointer.current !== null &&
      activePointer.current !== event.pointerId
    ) {
      return;
    }

    if (bar) {
      bar.classList.remove("is-dragging");
    }

    dragging.current = false;
    activePointer.current = null;
    dragMoved.current = false;
  };

  const renderCompetition = (league: League) => {
    const active = activeLeague === league.id;

    const teamCount = clubs.filter(
      (club) => club.league_id === league.id && club.is_active
    ).length;

    return (
      <button
        key={league.id}
        type="button"
        className={`league-card ${active ? "active" : ""}`}
        onClick={() => handleCompetitionChange(league)}
        aria-pressed={active}
      >
        <span className="league-emblem">
          {league.logo_url ? (
            <img src={league.logo_url} alt={`${league.name} logo`} />
          ) : (
            <span className="league-fallback">
              {getLeagueShortName(league.name)}
            </span>
          )}
        </span>

        <span className="league-name">{league.name}</span>

        <span className="league-team-count">
          {teamCount} {teamCount === 1 ? "TEAM" : "TEAMS"}
        </span>

        {active && <span className="league-active-line" />}
      </button>
    );
  };

  if (loading) {
    return (
      <section className="championship-browser championship-loading">
        <span className="championship-loading-dot" />
        LOADING CHAMPIONSHIPS
      </section>
    );
  }

  if (visibleLeagues.length === 0) return null;

  const isNationalCategory = activeCategory === "NATIONAL TEAMS";

  return (
    <section className="championship-browser">
      <div className="championship-hero">
        <div className="championship-hero-content">
          <p className="championship-eyebrow">
            RAZZI SHOP · FOOTBALL CULTURE
          </p>

          <h2>
            CHOOSE YOUR{" "}
            <span>{isNationalCategory ? "NATION." : "LEAGUE."}</span>
          </h2>

          <p className="championship-subtitle">
            {isNationalCategory
              ? "Choose an international competition and find your national team"
              : "Find your favorite competition and shop the best jerseys"}
          </p>
        </div>

        <div className="championship-hero-icon">
          <Trophy size={31} />
        </div>
      </div>

      <div className="championship-panel">
        <div className="championship-panel-heading">
          <h3>
            <span className="heading-red-line" />
            {isNationalCategory
              ? "INTERNATIONAL COMPETITIONS"
              : "LEAGUES & CUPS"}
          </h3>

          <span className="competition-total">
            <Trophy size={15} />
            {visibleLeagues.length} COMPETITIONS AVAILABLE
          </span>
        </div>

        <div
          className="all-competitions-list"
          ref={barRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDragging}
          onPointerCancel={finishDragging}
          onPointerLeave={(event) => {
            if (dragging.current) finishDragging(event);
          }}
        >
          {visibleLeagues.map(renderCompetition)}
        </div>

        {activeLeague !== null && activeLeagueData && (
          <div className="teams-area" key={activeLeague}>
            <div className="teams-heading">
              <div>
                <p>
                  {isNationalCategory
                    ? "NATIONAL TEAM COLLECTION"
                    : isCup(activeLeagueData)
                      ? "COMPETITION COLLECTION"
                      : "OFFICIAL CLUB COLLECTION"}
                </p>

                <h3>
                  {activeLeagueData.name}{" "}
                  <span>{isNationalCategory ? "NATIONS" : "CLUBS"}</span>
                </h3>
              </div>

              <span className="teams-count">
                {visibleClubs.length}{" "}
                {isNationalCategory ? "TEAMS" : "CLUBS"}
              </span>
            </div>

            {visibleClubs.length > 0 ? (
              <div className="teams-list">
                <button
                  type="button"
                  className={`team-card all-teams ${
                    selectedClub === "" ? "selected" : ""
                  }`}
                  onClick={() => onClubSelect("", null, activeLeague)}
                >
                  <span className="team-logo all-teams-logo">
                    <Shield size={29} />
                  </span>

                  <span className="team-name">
                    {isNationalCategory ? "ALL TEAMS" : "ALL CLUBS"}
                  </span>
                  <ChevronRight className="team-arrow" size={14} />
                </button>

                {visibleClubs.map((club) => (
                  <button
                    type="button"
                    key={club.id}
                    className={`team-card ${
                      selectedClub === club.name ? "selected" : ""
                    }`}
                    onClick={() =>
                      onClubSelect(club.name, club.id, club.league_id)
                    }
                  >
                    <span className="team-logo">
                      {club.logo_url ? (
                        <img src={club.logo_url} alt={club.name} />
                      ) : (
                        <Shield size={28} />
                      )}
                    </span>

                    <span className="team-name">{club.name}</span>
                    <ChevronRight className="team-arrow" size={14} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="no-teams-message">
                No teams added to this competition yet.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const ROOT = process.cwd();

function loadEnv() {
  for (const filename of [".env.local", ".env"]) {
    const filepath = path.join(ROOT, filename);

    if (!fs.existsSync(filepath)) continue;

    const content = fs.readFileSync(filepath, "utf8");

    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*([\w]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;

      const key = match[1];
      const value = match[2].replace(/^["']|["']$/g, "");

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

loadEnv();

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;

const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing Supabase URL or service role key.");
  console.error("Add SUPABASE_SERVICE_ROLE_KEY to .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const LEAGUES = [
  { name: "Premier League", code: "E0" },
  { name: "La Liga", code: "SP1" },
  { name: "Serie A", code: "I1" },
  { name: "Bundesliga", code: "D1" },
  { name: "Ligue 1", code: "F1" },
];

const SEASONS = Array.from({ length: 18 }, (_, index) => {
  const start = 2008 + index;
  const end = start + 1;

  return {
    label: `${start}/${String(end).slice(-2)}`,
    code: `${String(start).slice(-2)}${String(end).slice(-2)}`,
  };
});

function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (quoted && next === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;

      row.push(value.trim());

      if (row.some(Boolean)) rows.push(row);

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value.trim());

  if (row.some(Boolean)) rows.push(row);

  return rows;
}

function normalizeHeader(value) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

async function getTeams(league, season) {
  const url = `https://www.football-data.co.uk/mmz4281/${season.code}/${league.code}.csv`;
  const response = await fetch(url);

  if (!response.ok) {
    console.warn(
      `Unavailable: ${league.name} ${season.label} (${response.status})`
    );
    return [];
  }

  const buffer = await response.arrayBuffer();
  const csv = new TextDecoder("windows-1252").decode(buffer);
  const rows = parseCSV(csv);

  if (!rows.length) return [];

  const headers = rows[0].map(normalizeHeader);

  const homeIndex = headers.indexOf("hometeam");
  const awayIndex = headers.indexOf("awayteam");

  if (homeIndex === -1 || awayIndex === -1) {
    console.warn(
      `Unexpected CSV columns: ${league.name} ${season.label}`
    );
    return [];
  }

  const teams = new Set();

  for (const row of rows.slice(1)) {
    const home = row[homeIndex]?.trim();
    const away = row[awayIndex]?.trim();

    if (home) teams.add(home);
    if (away) teams.add(away);
  }

  return [...teams].sort((a, b) => a.localeCompare(b));
}

async function importTeams() {
  let totalInserted = 0;
  let totalSkipped = 0;

  console.log("==================================");
  console.log("RAZZI SHOP - KIT ARCHIVE IMPORT");
  console.log("==================================");

  for (const league of LEAGUES) {
    for (const season of SEASONS) {
      console.log(`\nLoading ${league.name} ${season.label}...`);

      try {
        const teams = await getTeams(league, season);

        if (!teams.length) {
          totalSkipped++;
          continue;
        }

        const records = teams.map((clubName) => ({
          league: league.name,
          season: season.label,
          club_name: clubName,
        }));

        const { error } = await supabase
          .from("kit_archive_clubs")
          .upsert(records, {
            onConflict: "league,season,club_name",
            ignoreDuplicates: true,
          });

        if (error) {
          throw new Error(error.message);
        }

        totalInserted += teams.length;

        console.log(
          `SUCCESS: ${teams.length} teams - ${league.name} ${season.label}`
        );
      } catch (error) {
        totalSkipped++;

        console.error(
          `ERROR: ${league.name} ${season.label}:`,
          error.message
        );
      }
    }
  }

  console.log("\n==================================");
  console.log("IMPORT FINISHED");
  console.log(`Teams processed: ${totalInserted}`);
  console.log(`Unavailable/failed seasons: ${totalSkipped}`);
  console.log("==================================");

  const { count, error } = await supabase
    .from("kit_archive_clubs")
    .select("*", { count: "exact", head: true });

  if (!error) {
    console.log(`Total clubs in database: ${count}`);
  } else {
    console.error("Could not count clubs:", error.message);
  }
}

importTeams().catch((error) => {
  console.error("Import failed:", error);
  process.exit(1);
});
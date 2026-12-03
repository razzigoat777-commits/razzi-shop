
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

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing Supabase URL or service role key.");
  console.error("Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const teams = [
  "Afghanistan", "Albania", "Algeria", "American Samoa", "Andorra",
  "Angola", "Anguilla", "Antigua and Barbuda", "Argentina", "Armenia",
  "Aruba", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain",
  "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin",
  "Bermuda", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana",
  "Brazil", "British Virgin Islands", "Brunei Darussalam", "Bulgaria",
  "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia", "Cameroon",
  "Canada", "Cayman Islands", "Central African Republic", "Chad",
  "Chile", "China PR", "Chinese Taipei", "Colombia", "Comoros",
  "Congo", "Congo DR", "Cook Islands", "Costa Rica", "Côte d'Ivoire",
  "Croatia", "Cuba", "Curaçao", "Cyprus", "Czechia", "Denmark",
  "Djibouti", "Dominica", "Dominican Republic", "DPR Korea", "Ecuador",
  "Egypt", "El Salvador", "England", "Equatorial Guinea", "Eritrea",
  "Estonia", "Eswatini", "Ethiopia", "Faroe Islands", "Fiji", "Finland",
  "France", "Gabon", "Georgia", "Germany", "Ghana", "Gibraltar",
  "Greece", "Grenada", "Guam", "Guatemala", "Guinea", "Guinea-Bissau",
  "Guyana", "Haiti", "Honduras", "Hong Kong, China", "Hungary",
  "Iceland", "India", "Indonesia", "IR Iran", "Iraq", "Israel", "Italy",
  "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Korea Republic",
  "Kosovo", "Kuwait", "Kyrgyz Republic", "Laos", "Latvia", "Lebanon",
  "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania",
  "Luxembourg", "Macau, China", "Madagascar", "Malawi", "Malaysia",
  "Maldives", "Mali", "Malta", "Mauritania", "Mauritius", "Mexico",
  "Moldova", "Mongolia", "Montenegro", "Montserrat", "Morocco",
  "Mozambique", "Myanmar", "Namibia", "Nepal", "Netherlands",
  "New Caledonia", "New Zealand", "Nicaragua", "Niger", "Nigeria",
  "North Macedonia", "Northern Ireland", "Norway", "Oman", "Pakistan",
  "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru",
  "Philippines", "Poland", "Portugal", "Puerto Rico", "Qatar",
  "Republic of Ireland", "Romania", "Russia", "Rwanda", "Samoa",
  "San Marino", "São Tomé and Príncipe", "Saudi Arabia", "Scotland",
  "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore",
  "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa",
  "South Sudan", "Spain", "Sri Lanka", "St Kitts and Nevis", "St Lucia",
  "St Vincent and the Grenadines", "Sudan", "Suriname", "Sweden",
  "Switzerland", "Syria", "Tahiti", "Tajikistan", "Tanzania", "Thailand",
  "The Gambia", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago",
  "Tunisia", "Türkiye", "Turkmenistan", "Turks and Caicos Islands",
  "Uganda", "Ukraine", "United Arab Emirates", "Uruguay",
  "US Virgin Islands", "USA", "Uzbekistan", "Vanuatu", "Venezuela",
  "Vietnam", "Wales", "Yemen", "Zambia", "Zimbabwe"
];

async function importNationalTeams() {
  const rows = teams.map((team_name) => ({
    team_name,
    confederation: null,
  }));

  console.log("==================================");
  console.log("RAZZI SHOP - NATIONAL TEAMS IMPORT");
  console.log("==================================");
  console.log(`Teams to import: ${rows.length}`);

  for (let i = 0; i < rows.length; i += 100) {
    const batch = rows.slice(i, i + 100);

    const { error } = await supabase
      .from("national_teams_archive_teams")
      .upsert(batch, { onConflict: "team_name" });

    if (error) {
      throw new Error(`Batch ${Math.floor(i / 100) + 1}: ${error.message}`);
    }

    console.log(`Imported batch ${Math.floor(i / 100) + 1}: ${batch.length} teams`);
  }

  console.log("==================================");
  console.log(`SUCCESS: Imported/updated ${teams.length} teams.`);
  console.log("==================================");
}

importNationalTeams().catch((error) => {
  console.error("National teams import failed:", error);
  process.exit(1);
});

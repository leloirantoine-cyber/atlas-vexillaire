#!/usr/bin/env node
/**
 * build.js
 * ---------------------------------------------------------
 * 1. Lit tous les fichiers JSON dans data/countries/
 * 2. Vérifie que chaque fiche a bien tous les champs requis
 * 3. Si tout est valide, assemble tout dans data/countries.json
 *    (le fichier que le site charge réellement)
 *
 * Usage : node tools/build.js
 * ---------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');

const COUNTRIES_DIR = path.join(__dirname, '..', 'data', 'countries');
const OUTPUT_FILE = path.join(__dirname, '..', 'data', 'countries.json');

const REQUIRED_FIELDS = ['code', 'isoNumeric', 'name', 'continent', 'lat', 'lng', 'adopted', 'colors', 'symbols', 'origin', 'alts'];
const VALID_CONTINENTS = ['Afrique', 'Amériques', 'Asie', 'Europe', 'Océanie'];

let errors = [];
let warnings = [];
let countries = [];

function validateEntry(filename, entry) {
  const fileErrors = [];

  // Champs requis présents
  REQUIRED_FIELDS.forEach(field => {
    if (entry[field] === undefined || entry[field] === null || entry[field] === '') {
      fileErrors.push(`champ manquant ou vide : "${field}"`);
    }
  });

  // Le code doit correspondre au nom du fichier
  const expectedCode = filename.replace('.json', '');
  if (entry.code && entry.code !== expectedCode) {
    fileErrors.push(`le champ "code" ("${entry.code}") ne correspond pas au nom du fichier ("${expectedCode}.json")`);
  }

  // Le code doit faire 2 lettres (format ISO 3166-1 alpha-2, utilisé par flagcdn.com)
  if (entry.code && !/^[a-z]{2}$/.test(entry.code)) {
    fileErrors.push(`le champ "code" doit être composé de 2 lettres minuscules (reçu : "${entry.code}")`);
  }

  // isoNumeric : 3 chiffres (ISO 3166-1 numérique), utilisé pour identifier le pays cliqué sur le globe
  if (entry.isoNumeric && !/^\d{3}$/.test(entry.isoNumeric)) {
    fileErrors.push(`le champ "isoNumeric" doit être composé de 3 chiffres, avec des zéros de tête si besoin (reçu : "${entry.isoNumeric}")`);
  }

  // Continent valide
  if (entry.continent && !VALID_CONTINENTS.includes(entry.continent)) {
    warnings.push(`${filename} : continent "${entry.continent}" inhabituel (attendu parmi : ${VALID_CONTINENTS.join(', ')})`);
  }

  // Coordonnées plausibles
  if (typeof entry.lat !== 'number' || entry.lat < -90 || entry.lat > 90) {
    fileErrors.push(`"lat" doit être un nombre entre -90 et 90`);
  }
  if (typeof entry.lng !== 'number' || entry.lng < -180 || entry.lng > 180) {
    fileErrors.push(`"lng" doit être un nombre entre -180 et 180`);
  }

  // colors : tableau non vide, chaque entrée a label + meaning
  if (Array.isArray(entry.colors)) {
    if (entry.colors.length === 0) fileErrors.push('"colors" est vide — au moins une couleur attendue');
    entry.colors.forEach((c, i) => {
      if (!c.label) fileErrors.push(`colors[${i}] : "label" manquant`);
      if (!c.meaning) fileErrors.push(`colors[${i}] : "meaning" manquant`);
    });
  } else if (entry.colors !== undefined) {
    fileErrors.push('"colors" doit être un tableau');
  }

  // symbols : tableau (peut être vide si le drapeau n'a pas de symbole distinct, mais on prévient)
  if (Array.isArray(entry.symbols)) {
    entry.symbols.forEach((s, i) => {
      if (!s.label) fileErrors.push(`symbols[${i}] : "label" manquant`);
      if (!s.meaning) fileErrors.push(`symbols[${i}] : "meaning" manquant`);
    });
  } else if (entry.symbols !== undefined) {
    fileErrors.push('"symbols" doit être un tableau');
  }

  // alts : tableau, chaque entrée a name + era + desc
  if (Array.isArray(entry.alts)) {
    if (entry.alts.length === 0) warnings.push(`${filename} : "alts" est vide — aucun drapeau alternatif renseigné`);
    entry.alts.forEach((a, i) => {
      if (!a.name) fileErrors.push(`alts[${i}] : "name" manquant`);
      if (!a.era) fileErrors.push(`alts[${i}] : "era" manquant`);
      if (!a.desc) fileErrors.push(`alts[${i}] : "desc" manquant`);
    });
  } else if (entry.alts !== undefined) {
    fileErrors.push('"alts" doit être un tableau');
  }

  return fileErrors;
}

// ---------------------------------------------------------

if (!fs.existsSync(COUNTRIES_DIR)) {
  console.error(`✗ Dossier introuvable : ${COUNTRIES_DIR}`);
  process.exit(1);
}

const files = fs.readdirSync(COUNTRIES_DIR).filter(f => f.endsWith('.json'));

if (files.length === 0) {
  console.error(`✗ Aucun fichier .json trouvé dans ${COUNTRIES_DIR}`);
  process.exit(1);
}

files.forEach(filename => {
  const filepath = path.join(COUNTRIES_DIR, filename);
  const raw = fs.readFileSync(filepath, 'utf-8');
  let entry;
  try {
    entry = JSON.parse(raw);
  } catch (e) {
    errors.push(`✗ ${filename} : JSON invalide — ${e.message}`);
    return;
  }
  const fileErrors = validateEntry(filename, entry);
  if (fileErrors.length > 0) {
    fileErrors.forEach(err => errors.push(`✗ ${filename} : ${err}`));
  } else {
    countries.push(entry);
  }
});

// Vérifie l'absence de doublons de code
const codes = countries.map(c => c.code);
const duplicates = codes.filter((c, i) => codes.indexOf(c) !== i);
if (duplicates.length > 0) {
  errors.push(`✗ Codes en double : ${[...new Set(duplicates)].join(', ')}`);
}

// ---------------------------------------------------------
// Rapport

console.log(`\n📋 Validation de ${files.length} fiche(s) pays...\n`);

if (warnings.length > 0) {
  console.log('⚠️  Avertissements :');
  warnings.forEach(w => console.log(`   ${w}`));
  console.log('');
}

if (errors.length > 0) {
  console.log(`❌ ${errors.length} erreur(s) trouvée(s) — le fichier assemblé n'a PAS été mis à jour :\n`);
  errors.forEach(e => console.log(`   ${e}`));
  console.log('\nCorrige les erreurs ci-dessus puis relance : node tools/build.js\n');
  process.exit(1);
}

// Tri alphabétique par nom pour un fichier assemblé stable (diffs propres dans git)
countries.sort((a, b) => a.name.localeCompare(b.name, 'fr'));

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(countries, null, 2), 'utf-8');

console.log(`✅ ${countries.length} fiche(s) valide(s).`);
console.log(`✅ Fichier assemblé écrit : data/countries.json\n`);

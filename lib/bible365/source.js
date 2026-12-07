export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') { row.push(cell); cell = ''; }
    else if (!quoted && ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (quoted) throw Error('PARSE_ERROR');
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows.filter(r => r.some(Boolean));
}

// Retired legacy working-sheet routes. Never consult legacy env IDs or network.
export async function canonicalTable(name) {
  throw Error('LEGACY_NODE_RETIRED');
}

export function diagnostic(err) {
  const msg=String(err?.message || '');
  if (/^(UPSTREAM_\d{3}|ENV_MISSING|PARSE_ERROR|EMPTY_FEED|ASSET_MISSING|AUDIO_MAPPING_ERROR|LEGACY_NODE_RETIRED)$/.test(msg)) return msg;
  return /SCHEMA/.test(msg) ? 'PARSE_ERROR' : 'SOURCE_UNAVAILABLE';
}

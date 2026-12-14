const SPECIES_GLYPHS = [
  ['beef', 'COW'],
  ['cattle', 'COW'],
  ['cow', 'COW'],
  ['dairy', 'COW'],
  ['buffalo', 'BUF'],
  ['sheep', 'SHP'],
  ['lamb', 'SHP'],
  ['goat', 'GOT'],
  ['pig', 'PIG'],
  ['hog', 'PIG'],
  ['swine', 'PIG'],
  ['broiler', 'HEN'],
  ['layer', 'HEN'],
  ['chicken', 'HEN'],
  ['poultry', 'HEN'],
  ['duck', 'DUK'],
  ['turkey', 'TKY'],
  ['horse', 'HRS'],
  ['donkey', 'DNK'],
  ['rabbit', 'RBT'],
  ['bee', 'BEE'],
  ['honey', 'BEE'],
  ['fish', 'FSH'],
  ['worm', 'WRM'],
  ['guardian', 'DOG'],
  ['dog', 'DOG'],
  ['alpaca', 'ALP'],
] as const;

/** Short species-derived badge; falls back to the species initials. */
export function speciesGlyph(species: string | undefined): string {
  if (species === undefined) return 'HERD';
  const key = species.toLowerCase();
  for (const [needle, glyph] of SPECIES_GLYPHS) {
    if (key.includes(needle)) return glyph;
  }
  const compact = key.replace(/[^a-z0-9]/g, '');
  return compact.length === 0 ? 'HERD' : compact.slice(0, 3).toUpperCase();
}

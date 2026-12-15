// @lat: [[operator-dashboard#Web client#Game logic#Species label]]
const SPECIES_LABELS = [
  ['guardian', 'Guardian dogs'],
  ['dog', 'Guardian dogs'],
  ['layer', 'Laying hens'],
  ['broiler', 'Broilers'],
  ['chicken', 'Chickens'],
  ['poultry', 'Poultry'],
  ['dairy', 'Dairy cows'],
  ['beef', 'Beef cattle'],
  ['cattle', 'Cattle'],
  ['cow', 'Cattle'],
  ['buffalo', 'Buffalo'],
  ['sheep', 'Sheep'],
  ['lamb', 'Sheep'],
  ['goat', 'Goats'],
  ['pig', 'Pigs'],
  ['hog', 'Pigs'],
  ['swine', 'Pigs'],
  ['duck', 'Ducks'],
  ['turkey', 'Turkeys'],
  ['horse', 'Horses'],
  ['donkey', 'Donkeys'],
  ['rabbit', 'Rabbits'],
  ['honey', 'Honey bees'],
  ['bee', 'Honey bees'],
  ['fish', 'Fish'],
  ['worm', 'Worms'],
  ['alpaca', 'Alpacas'],
] as const;

/**
 * Plain plural name for a herd's species: `layer` reads as "Laying hens".
 * Unknown species keep their own word, title-cased.
 */
export function speciesLabel(species: string | undefined): string {
  if (species === undefined) return 'Herd';
  const key = species.toLowerCase();
  for (const [needle, label] of SPECIES_LABELS) {
    if (key.includes(needle)) return label;
  }
  return species.charAt(0).toUpperCase() + species.slice(1);
}

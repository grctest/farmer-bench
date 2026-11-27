/** Converts canonical farm quantities between standard units and scaled integers. */
import { assertSafeInteger } from './money.ts';
import { assertFiniteNumber, roundHalfEven } from './numerics.ts';

// @lat: [[core-primitives#Core primitives#Units]]
/** Canonical unit vocabularies by dimension (area, mass, volume, temperature, GDD).
 *
 * Purpose: the single spelling authority for every unit string in catalog
 * records, tool args, and ledger memos. Owner: core/units.ts.
 * Sync: adding a unit here requires the matching converter pair below and
 * the catalog schemas that validate unit strings.
 */
export const CANONICAL_UNITS = {
  area: ['m2', 'acre', 'ha'],
  mass: ['g', 'kg', 'lb', 'cwt', 'short_ton', 'tonne'],
  count: ['bunch', 'stem'],
  volume: ['mL', 'L', 'US_gal'],
  temperature: ['C', 'F'],
  growthDegreeDays: ['C_day', 'F_day'],
} as const;

/** Standard test weights in pounds per bushel, keyed by crop id.
 *
 * Purpose: converts bushel volumes to pounds for yield, storage, and
 * settlement math. Owner: core/units.ts (values follow standard test
 * weights). Sync: keys must stay aligned with BushelCrop and the crop
 * catalog ids that price by the bushel.
 */
export const BUSHEL_WEIGHT_POUNDS = {
  corn: 56,
  sorghum: 56,
  soybeans: 60,
  wheat: 60,
  oats: 32,
  barley: 48,
  canola: 50,
} as const;

/** Crops with a defined bushel test weight.
 *
 * Purpose: narrows bushel math to crops that actually have a test weight.
 * Owner: core/units.ts. Sync: key set is exactly the keys of
 * BUSHEL_WEIGHT_POUNDS above.
 */
export type BushelCrop = keyof typeof BUSHEL_WEIGHT_POUNDS;

const SQUARE_METRES_PER_ACRE = 4046.8564224;
const ACRES_PER_HECTARE = 10000 / SQUARE_METRES_PER_ACRE;
const KILOGRAMS_PER_POUND = 0.45359237;
const LITRES_PER_US_GALLON = 3.785411784;

/** Converts acres to the canonical internal area unit, square metres. */
export function acresToSquareMetres(acres: number): number {
  return convertByFactor(acres, SQUARE_METRES_PER_ACRE);
}

/** Converts internal square metres to agent-facing acres. */
export function squareMetresToAcres(squareMetres: number): number {
  return convertByFactor(squareMetres, 1 / SQUARE_METRES_PER_ACRE);
}

/** Converts hectares to acres using the canonical area ratio. */
export function hectaresToAcres(hectares: number): number {
  return convertByFactor(hectares, ACRES_PER_HECTARE);
}

/** Converts acres to hectares using the inverse canonical area ratio. */
export function acresToHectares(acres: number): number {
  return convertByFactor(acres, 1 / ACRES_PER_HECTARE);
}

/** Converts kilograms per hectare to the published pounds-per-acre unit. */
export function kilogramsPerHectareToPoundsPerAcre(value: number): number {
  return convertByFactor(value, 1 / KILOGRAMS_PER_POUND / ACRES_PER_HECTARE);
}

/** Converts pounds per acre to kilograms per hectare. */
export function poundsPerAcreToKilogramsPerHectare(value: number): number {
  return convertByFactor(value, KILOGRAMS_PER_POUND * ACRES_PER_HECTARE);
}

/** Converts US gallons to the canonical liquid-volume unit, litres. */
export function usGallonsToLitres(gallons: number): number {
  return convertByFactor(gallons, LITRES_PER_US_GALLON);
}

/** Converts litres to US gallons using the exact US gallon definition. */
export function litresToUsGallons(litres: number): number {
  return convertByFactor(litres, 1 / LITRES_PER_US_GALLON);
}

/** Converts pounds to kilograms using the international avoirdupois definition. */
export function poundsToKilograms(pounds: number): number {
  return convertByFactor(pounds, KILOGRAMS_PER_POUND);
}

/** Converts kilograms to pounds using the inverse international definition. */
export function kilogramsToPounds(kilograms: number): number {
  return convertByFactor(kilograms, 1 / KILOGRAMS_PER_POUND);
}

/** Converts a US hundredweight (100 lb) to kilograms. */
export function hundredweightsToKilograms(hundredweights: number): number {
  return convertByFactor(hundredweights, 100 * KILOGRAMS_PER_POUND);
}

/** Converts kilograms to US hundredweights. */
export function kilogramsToHundredweights(kilograms: number): number {
  return convertByFactor(kilograms, 1 / (100 * KILOGRAMS_PER_POUND));
}

/** Converts a US short ton (2,000 lb) to kilograms. */
export function shortTonsToKilograms(shortTons: number): number {
  return convertByFactor(shortTons, 2000 * KILOGRAMS_PER_POUND);
}

/** Converts kilograms to US short tons. */
export function kilogramsToShortTons(kilograms: number): number {
  return convertByFactor(kilograms, 1 / (2000 * KILOGRAMS_PER_POUND));
}

/** Converts metric tonnes to kilograms. */
export function tonnesToKilograms(tonnes: number): number {
  return convertByFactor(tonnes, 1000);
}

/** Converts kilograms to metric tonnes. */
export function kilogramsToTonnes(kilograms: number): number {
  return convertByFactor(kilograms, 1 / 1000);
}

/** Converts a crop-specific bushel quantity to kilograms using frozen standard weights. */
export function bushelsToKilograms(crop: BushelCrop, bushels: number): number {
  return convertByFactor(
    bushels,
    BUSHEL_WEIGHT_POUNDS[crop] * KILOGRAMS_PER_POUND,
  );
}

/** Converts kilograms to crop-specific bushels using frozen standard weights. */
export function kilogramsToBushels(
  crop: BushelCrop,
  kilograms: number,
): number {
  return convertByFactor(
    kilograms,
    1 / (BUSHEL_WEIGHT_POUNDS[crop] * KILOGRAMS_PER_POUND),
  );
}

/** Converts a Fahrenheit temperature to Celsius. */
export function fahrenheitToCelsius(fahrenheit: number): number {
  return assertFiniteNumber(
    ((assertFiniteNumber(fahrenheit, 'fahrenheit') - 32) * 5) / 9,
    'celsius',
  );
}

/** Converts a Celsius temperature to Fahrenheit. */
export function celsiusToFahrenheit(celsius: number): number {
  return assertFiniteNumber(
    (assertFiniteNumber(celsius, 'celsius') * 9) / 5 + 32,
    'fahrenheit',
  );
}

/**
 * Fahrenheit degree-days per Celsius degree-day (scale factor 1.8, no offset).
 * Owner: core/units.ts. Sync: multiply only — never add/subtract 32 as
 * celsiusToFahrenheit does for absolute temperature; canonical GDD is C-days.
 */
export const GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8;

/** Converts Fahrenheit degree-days to the canonical Celsius degree-day unit. */
export function fahrenheitDaysToCelsiusDays(fahrenheitDays: number): number {
  return convertByFactor(fahrenheitDays, 1 / GDD_FAHRENHEIT_PER_CELSIUS_DAY);
}

/** Converts Celsius degree-days to Fahrenheit degree-days. */
export function celsiusDaysToFahrenheitDays(celsiusDays: number): number {
  return convertByFactor(celsiusDays, GDD_FAHRENHEIT_PER_CELSIUS_DAY);
}

/** Scales a value into a safe integer representation with half-even rounding. */
export function toScaledInteger(
  value: number,
  scale: number,
  name = 'value',
): number {
  assertFiniteNumber(value, name);
  assertSafeInteger(scale, 'scale');
  if (scale < 1) {
    throw new RangeError('scale must be a positive safe integer');
  }
  return assertSafeInteger(roundHalfEven(value * scale, name), name);
}

/** Converts a safe scaled integer back to its binary64 display value. */
export function fromScaledInteger(
  value: number,
  scale: number,
  name = 'value',
): number {
  assertSafeInteger(value, name);
  assertSafeInteger(scale, 'scale');
  if (scale < 1) {
    throw new RangeError('scale must be a positive safe integer');
  }
  return assertFiniteNumber(value / scale, name);
}

/** Applies a finite unit ratio and rejects overflow or invalid input values. */
function convertByFactor(value: number, factor: number): number {
  return assertFiniteNumber(
    assertFiniteNumber(value) * factor,
    'converted value',
  );
}

/** Validity gate id enumeration kept in a leaf module so registry observers can read it without a cycle. */
// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
// @lat: [[validity#Validity#Publication gates]]
export const GATE_IDS = [
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
  'V7',
  'V8',
  'V9',
  'V10',
  'V11',
  'V12',
  'V13',
] as const;

export type ValidityGateId = (typeof GATE_IDS)[number];

// @lat: [[validity#Validity#Publication and validity#Default and strict publication profiles]]
/** Gate ids required by the strict release profile. */
export const STRICT_RELEASE_GATE_IDS: readonly ValidityGateId[] = GATE_IDS;

/** Gate ids required on every publication path (conditional V10-V12 excluded). */
export const MANDATORY_GATE_IDS: readonly ValidityGateId[] = GATE_IDS.filter(
  (id) => id !== 'V10' && id !== 'V11' && id !== 'V12',
);

/** V7's floor: a dominance sweep needs at least four seeds (and four strategies). */
export const DOMINANCE_MIN_SEEDS = 4;

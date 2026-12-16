// @lat: [[design-decisions#Design decisions#Cycle-free module graph]]
/** NMP filing fee constants kept in a leaf module to break state-invariant cycles. */

/** Fee for a synthetic NMP filing (waived). */
export const SYNTHETIC_NMP_FILING_FEE_CENTS = 0;

/** Legacy NMP filing fee retained for historical state validation. */
export const LEGACY_NMP_FILING_FEE_CENTS = 8_000;

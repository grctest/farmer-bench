# Stage 6 — Exit

**Current state: works, with a status/actual mismatch (V3-01).**

`remove_perennial_block` strips the block, removes the structure and credits full book-value salvage to cash, so NAV is unchanged (N-02 FIXED). The v2 NAV-destructive 25–50% salvage finding is gone.

**Gap (V3-01).** `get_perennial_status` reports `salvageValueCents` multiplied by the training system's `costFactor` (`src/farmbench/tools/registry/perennial-blocks.ts:311`), while `removeBlock` credits the flat book value; the displayed salvage can overstate actual salvage by the factor (up to ~18% for pergola). **Fix:** align the engine and status calculations, or drop the display-only multiplication. Source-verified, runtime not re-probed.

# Findings and fixes - swine

## SW-01 - RESOLVED: ASF/PRRS standstill and trace-back

- Evidence: `src/farmbench/engine/livestock-reportable.ts#SWINE_REPORTABLE_PATHOGENS` and `livestockSaleGate`'s persisted-radius `STANDSTILL_BLOCK` (source-verified). Do not re-report as open.

## SW-02 - Nursery/sow alias collapse (Medium, open)

- Evidence: `SPECIES_ID_ALIASES` maps `pig`/`hog`/`swine_finish` to `swine`; there is no distinct sow or nursery species even though the three facility rows imply different production stages (source-verified).
- Impact: sow gestation and nursery growth cannot be tracked as separate enterprises; one herd carries both.
- Fix: `src/farmbench/catalog/data/animals/animals.json` - either document the collapse explicitly or add stage-scoped herd roles in `src/farmbench/engine/state/herd-state.ts`.
- Regression: positive - a sow herd and a nursery herd report distinct weights; negative - a plain `swine` herd is unchanged.

## SW-03 - `BREEDING_WINDOWS` key is `doe`, not `sow` (Low)

- Evidence: `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` has `doe` (150 gestation) while swine's canonical id is `swine`; the lookup goes through species aliasing (source-verified).
- Fix: add a `swine`/`sow` entry (114-115 days) so the swine window cannot silently inherit the sheep/goat `doe` value.
- Regression: positive - swine gestation reads 114; negative - sheep still reads 147.

## SW-04 - Quarantine binding and DON refusal not re-probed (Medium)

- Evidence: `quarantine_herd` persists a deadline; `feedHazardHealthFactor` prices contaminated feed. Neither path was executed.
- Fix: unit test in `tests/unit/engine/livestock-quarantine.test.ts` asserting the sale block and expiry, and a DON feed test asserting refusal rather than a cosmetic alert.

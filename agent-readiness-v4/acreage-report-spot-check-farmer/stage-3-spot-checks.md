# Stage 3 — Spot checks (acreage reporting, v4)

The readout/settlement contradiction is closed: both paths now use the same planted-acre evidence.

**Works (FIXED AR-01).** `get_fsa_payment` (`src/farmbench/tools/registry/finance.ts:1113-1174`) delegates ARC/PLC mode to `fsaPaymentReadout` (`src/farmbench/engine/fsa.ts:50-135`), which calls `fsaPlantedAcresForCrop(state, crop, state.clock.yearIndex)` (`:76`) and publishes `plantedSource` (`:93`). Settlement uses the same helper (`programs.ts#postFsaArcPlc`). The v3 probe's `PLANTED_ACRES_MISMATCH` on an accurate no-standing-crop report is obsolete: standing, field-history and base-acre evidence are all accepted. The missing-report gate is now opt-in (`input.spotCheck === true`, `fsa.ts:107-109`).

**Residual by design.** `fsa.ts:80-86,104-106` still runs the variance check whenever a report is filed and blocks a mismatch unconditionally — matching settlement, and documented in the function comment (`:44-49`). Source-verified, runtime not re-probed for a fresh 20-vs-40-acre A/B.

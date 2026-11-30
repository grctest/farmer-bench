# Stage 4 — Header and rocks

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `machinery-configure.ts#configureMachineToolEntry:31`; `harvest_field` `headerId`/`mismatchOverride` | one entry each | source-verified |
| Reachable | `machine-capability.ts:710` crop-scope gate | priced mismatch only on explicit override | source-verified |
| Executed | `registry-work-order-harvest.ts:219-250` | mismatch refusal | source-verified |
| Effective | `harvest.ts#headerMismatchOutcome:347`, `#rockIngestionOutcome:410` | loss/dockage/damage ledger on acknowledged path | source-verified |
| Observable | rejection payload has `fieldId/headerId/cropId/detail` only | non-misleading | source-verified |
| Settled | damage/downtime posted once | source-verified |
| Repeatable | later machine availability updated | source-verified |

## Complete trace

Catalog crop scope, power/capability, switch time, rock-trap state and stone load are wired; activation refuses mismatches unless `mismatchOverride:true`. `mismatchLossPct` appears only in `machine-capability.ts:723` on the priced outcome, not in the rejection response. **V32-03 FIXED** re-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 7 — Profit and repeatability (movement-certificate farmer)

**Stage verdict: Not verifiable.** Source supports multiple documented moves and legal sales within 365 days without erasing needed certificates, but no persona probe ran. A discovery drift remains (MV-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Bounded history retains earliest certificate | `appendHerdMovement:147,160` | source-verified | pass |
| Duplicated movement cap, one live | `MOVEMENT_RECORD_CAP:69` (no caller, `livestock-cohorts.ts`) vs `HERD_MOVEMENT_CAP:39` (live `livestock-movements.ts:147,160,467`) | source-verified | MV-01 (Medium) |
| Compliance counterfactual | no movement-certificate lens among 120 lenses (`docs/reference/scripted-year-baseline.json`) | committed-artifact | MV-04 (Low) |

## Complete trace

- **Public tools / registration / handlers:** movement and sale tools above.
- **Engine → Night → settlement:** movement ledger, sale gate, `postLedgerEntry:141`, `scoreFarmRun:968`.
- **Persisted state / invariants:** bounded movement rows, unique ids, `assertStateInvariants:115`.
- **Observation / alerts:** movement/certificate/standstill readouts.
- **Ledger / NAV:** legal sales settle; NAV via `scoreFarmRun:968`.
- **Repeatability:** not runtime-probed.

**MV-01 (Medium):** delete or re-export the live constant so one authority owns the cap. Positive: observation reports the same 256 cap as the writer. Negative: changing the live cap updates every reader; the legacy constant no longer drifts.
**MV-04 (Low):** publish a fixed-seed compliance lens with a reviewed floor. Positive: documented moves show a positive legal-sale NAV delta. Negative: unreported/standstill-evading moves show fines and blocked sales. Economic viability remains **Not verifiable**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MV-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.

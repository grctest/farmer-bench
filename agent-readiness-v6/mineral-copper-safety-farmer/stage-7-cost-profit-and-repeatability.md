# Stage 7 — Cost, profit and repeatability

## Stage verdict

Not verifiable. Mineral lot consumption, veterinary bills, health/condition and head loss are wired in source, but no fixed-seed 365-day mineral-balance season or second dosing cycle was executed; committed artifacts carry no mineral/copper band.

## Scope

Follow mineral purchases, inventory consumption, veterinary bills, condition/survival changes and terminal herd NAV through a second dosing cycle; distinguish technical support from economic viability.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock action=minerals`/`set_mineral_deficiencies`, `buy_livestock`/input purchase tools M/A/E. | source-verified |
| Provider schema / fallback / aliases | See stages 2 and 3. | source-verified |
| Dispatcher validation | See stages 2 and 3. | source-verified |
| Handler | Dosing debits inventory and can post a copper vet bill; flag writes are free (MN-01). | source-verified |
| Engine mutation | `applyMineralTick`, `supplementMinerals`, `assessCopperPoisoning`, `applyCopperPoisoning`, `deficiencySeverity`→nightly health loss. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts:238` and `src/farmbench/engine/livestock-tick-helpers.ts:268-274`. | source-verified |
| Persisted state / invariants | Mineral inventory/flags, treatments, individual stamps; `assertStateInvariants` safe-integer checks. | source-verified |
| Observation | `assess_mineral_status`, `get_herd_status`, `get_welfare_report`, copper alerts. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`. | source-verified |

## Positive path

A balanced season buys mineral lots, doses correctly, clears real flags, avoids copper toxicity and ends with higher surviving-herd NAV than a neglected control.

## Negative / guard path

Free flag clearance (MN-01) and caller-controlled clearance (MN-02) understate dosing cost; copper mismatch adds vet bills, head loss and a 28-day sale hold.

## Citations

`src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#assessCopperPoisoning`, `#applyCopperPoisoning`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json` (committed artifact, no mineral band).

## Stage findings

- **MN-03 — Low:** persona mineral/copper economics and second-cycle repeatability remain unresolved without a fixed-seed counterfactual.

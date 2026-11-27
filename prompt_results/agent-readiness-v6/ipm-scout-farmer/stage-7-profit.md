# Stage 7: Profit — IPM scout farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

Scouting/treatment costs, avoided pest loss, crop quality, harvest grade, inventory value, sale cash and NAV; threshold discipline versus calendar spraying and no-treatment control.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No persona run executed | source-verified |
| Engine mutation | Paid scout 1,500 cents + per-acre; treatment consumes inventory; `fieldPestQuality` feeds grade | source-verified |
| Scheduler / Night caller | `agronomy.ts` night settlement writes quality/resistance; `harvest.ts#harvestGrade` reads quality | source-verified |
| Persisted state / invariants | `assertStateInvariants` checks lot quantities and ids | source-verified |
| Ledger / NAV / scoring | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path (source-derived, not probed)

Threshold discipline avoids unnecessary chemical cost while preserving quality and grade; this is a mechanism, not a measured return.

## Negative / guard path (source-derived)

Calendar spraying pays for treatments and resistance buildup; H-40-1 means the degree-day edge is not actually live, so persona differentiation is weaker than advertised.

## Exact source citations

- `src/farmbench/engine/agronomy.ts#fieldPestQuality`
- `src/farmbench/engine/harvest.ts#harvestGrade`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-40-1 (economic, not verifiable):** no seed/ruleset/opening scenario was executed; persona profitability and the threshold-versus-calendar contrast remain unmeasured.

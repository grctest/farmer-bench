# Stage 7: profit (conception-to-weaning, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun` | `engine/ledger.ts`, `engine/scoring.ts` | service/assist/neonatal costs, sale receipts, herd NAV | source-verified |
| Effective | `livestockNavValueCents`, forced-liquidation value | `engine/zone-observability.ts`, `engine/scoring.ts` | surviving head valued once | source-verified |
| Durable | `assertStateInvariants`, `assertLivestock` | `engine/state/invariants.ts`, `invariants-livestock.ts` | cohort/individual consistency, year boundary | source-verified |
| Counterfactual | `v6-weaned-calf-premium-farmer` | `runner/lifecycle-drivers-environmental.ts:1595-1599` | harness proxy | committed-artifact |

## Trace

Service/assist/neonatal costs, surviving head, growth, sale receipts, herd NAV and forced-liquidation value post through the live ledger/scoring paths; `assertStateInvariants`/`assertLivestock` guardcohort/individual IDs, newborn records and year-boundary births. A managed-versus-neglected reproduction comparison under one fixed seed was not executed, and the weaned-calf edge is priced only by a proxy lens. Economic viability is **not verifiable**; the reference driver's unprofitability (`README.md:3`) is whole-farm evidence, not a persona A/B.

Finding links: [C-01](../findings-and-fixes.md#c-01--mortalitycheck-is-a-compatibility-stub-not-the-mortality-engine), [C-02](../findings-and-fixes.md#c-02--timed-ai-parturition-rows-are-forecast-only-the-real-birth-clock-is-daysbred-partially-closed).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) C-01, C-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Historical stage analysis above is retained; no runtime probe was run.

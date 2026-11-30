# Stage 6: weaning and sale gates (conception-to-weaning, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed (absence) | public `wean` action | none — newborn ageing + `growth_curve`/weight reach saleable state | by design, per prompt | source-verified |
| Effective | `bodyConditionScore`, `bcsTrend`, `weightAtAgeKg`, `herdSufficiency` | `engine/livestock-depth.ts`, `livestock-growth.ts`, `livestock-tick-helpers.ts` | saleable head | source-verified |
| Executed | `livestockSaleGate` | `engine/livestock-sale-gate.ts`, single authoritative gate | standstill/quarantine/withdrawal/movement cert/deadstock/head | source-verified |
| Executed | `sellLivestock`, `sellLivestockProduct`, `send_to_processing`, `marketsToolEntries` | `tools/livestock/registry-livestock*.ts`, `tools/registry/markets.ts` | caller prices rejected, herd value removed once, balanced cash once | source-verified |

## Trace

There is no public `wean` action; newborns age and `growth_curve`/`weightAtAgeKg` reach a saleable state, as the prompt anticipates. All sale outlets route through `livestockSaleGate`, which enforces standstill, quarantine, withdrawal, movement-certificate, deadstock and head-count gates, rejects caller prices, removes herd value once and posts balanced cash exactly once. `v6-weaned-calf-premium-farmer` is a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1595-1599`), not a live wean gate (**committed-artifact**).

Finding link: none (the single-authority sale gate is intact; see [C-01](../findings-and-fixes.md#c-01--mortalitycheck-is-a-compatibility-stub-not-the-mortality-engine) for the mortality authority).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) C-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Historical stage analysis above is retained; no runtime probe was run.

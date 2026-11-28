# Findings and fixes — mineral-and-copper-safety farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| MN-01 | Medium | 5 | The 100-head attribution cap yields different sale-gate outcomes for one copper dose: `standard` writes one group treatment blocking the whole herd, realism detail stamps at most 100 individuals and leaves clean animals with `COHORT_MIXED_WITHDRAWAL`; `capped` is surfaced but the gate has no `attributionCapped` field | `engine/livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP:86`, `#applyCopperPoisoning:681-760` (`capped` at :723,:786); `engine/livestock-sale-gate.ts#livestockSaleGate` withdrawal branch (source-verified) | Document divergence in the read tool and, if parity is intended, stamp group treatment in both tiers or return `attributionCapped` in the gate result | Both detail levels report the same withdrawal scope for one dose | A capped flock in realism detail still shows mixed withdrawal when expected |
| MN-02 | Low | 4 | `assess_copper_risk` returns a read-only assessment via `assessCopperRisk`; the commit path re-calls `assessCopperPoisoning` rather than consuming the read result, so a future divergence would mislead the agent | `engine/livestock-nutrition.ts#assessCopperRisk:615`, `#assessCopperPoisoning:503`; `tools/livestock/registry-livestock-followups.ts:672-679` (commit), `:1159` (read) (source-verified) | Compute once in the handler and pass the same object to both, or return a stable `assessmentId` | Read risk and committed outcome agree on poisoned/head/vet cost | Changing one path cannot silently diverge from the other |
| MN-03 | Low | 7 | No balanced-vs-deficiency-vs-copper counterfactual; reference seeds 1–3 unprofitable | `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact) | Publish a fixed-seed mineral-lens counterfactual with a reviewed floor | Balanced dosing shows a positive health/NAV delta | Copper overdose shows vet bills, head loss and withdrawal losses |

Severity tally: Medium 1, Low 2.

## Now fixed / refuted in current source (historical)

- Prior "caller-forged deficiency flags create/clear economic effects without diagnosis": **refuted** — `setMineralDeficiencies` validates `deficiencyFlags` against a published set and `mineralStatus`/`mineralBalanceReport` derive state from persisted flags; no caller-created economic effect bypass (source-verified).
- Prior "hazard helpers have no live tick caller": **refuted** — `feedHazardTrigger` (`livestock-depth.ts:91`) is called at `:129`, `assessFeedHazard` (`livestock-ration.ts`), `feedHazardHealthFactor` (`livestock-health.ts`) and the Night active-feed-lot path in `advanceHerdForTick` (`livestock-tick.ts`) are live (source-verified).
- MN-01 prior "no capped disclosure": **partially resolved** — `applyCopperPoisoning` now returns `capped` (`livestock-nutrition.ts:723,786`), but sale-gate parity is still absent.

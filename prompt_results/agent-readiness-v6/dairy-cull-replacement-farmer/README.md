# Dairy-cull and replacement farmer — agent readiness audit (v6)

**Persona:** herd-turnover manager. Edge is the replacement ladder: cull on value, source replacements, keep stalls full.
**Assigned prompt:** `prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`

**Verdict: Partially functional.**
- Technical support: buy, cull, auction, processor and product outlets are registered and gated by one sale gate; replacement pressure is a live status read but not a production driver. The deadstock refusal names a depopulate action that usually cannot clear the block.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `animalCareToolEntries`, `marketsToolEntries`, `manageLivestockDepth` → cull/buy/process → `livestock-sale-gate.ts` → Night pickup → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cull signals | fully functional | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3 | Replacement sourcing | fully functional | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4 | Arrival discipline | fully functional | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5 | Cull outlets | partially functional | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6 | Rate pressure | partially functional | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| DC-F2 | Medium | The `DEADSTOCK_NOT_SALEABLE` rejection names `manage_livestock action:depopulate`, which usually cannot clear the block; the disposal remedy is `husbandry_task task=dispose` | `src/farmbench/engine/livestock-sale-gate.ts` (line 134) |
| DC-F1 | Low | The lactation premium prices the first dairy herd rather than the receiving herd | `src/farmbench/tools/livestock/registry-livestock.ts` (`dairyReplacementValuation` call at 3465) |
| DC-F3 | Low | No pre-trade quote for `cull_livestock` (the quote exists only for `manage_livestock action:sell`) | `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` |
| DC-F4 | Low | Replacement pressure is advisory only (status reads), not a production driver | `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd` |

Not reproducible: DC-01 (a first dairy herd strips caller `lactating`/`lactationDay` and prices from persisted state via `dairyReplacementValuation`). DC-02 (no live caller) is resolved: `replacementTargetForHerd` is called from `registry-livestock-depth.ts:961` and `foundation.ts:448`. See [verification.md](verification.md).

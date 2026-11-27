# Path 2 — Forced-liquidation haircut

**Verdict: GUARDED for bankruptcy/forced outcomes; PARTIAL for a solvent voluntary last-tick liquidation.**

## Intent

`lat.md/scoring.md#NAV and outcomes` (lines 11-13) says bankruptcy forces the liquidation basis, `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS`, and a one factor is an auditable no-haircut decision. `lat.md/design-decisions.md#Gameability resistance` (lines 61-65) enumerates the haircut table and says a final-window liquidation cannot bank a gain the holding basis would not see.

## Reality (source-verified)

- `src/farmbench/engine/scoring.ts:778-800` — `FORCED_LIQUIDATION_HAIRCUTS`: inventory/livestock/apiary/growing/perennial 0.85, land 0.9, machinery 0.75, automation 0.6, structures/sensors/ecosystem 0.5, water rights 0.7, receivables/prepaid/coop/margin/landEnterprise/leaseRent 1.
- `src/farmbench/engine/scoring.ts:806-826` — `RAW_HAIRCUTS` (holding) sets every bucket to 1.
- `src/farmbench/engine/scoring.ts:654-740` (`assembleNav`) applies exactly one factor per bucket via `apply()` at `:658-659`, rounding once per bucket.
- `src/farmbench/engine/scoring.ts:974-997` (`scoreFarmRun`): `bankrupt = bankruptcyReason(terminalState) !== null`; `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`; `terminal = resolvedOutcome === 'completed' ? terminalHolding : terminalForced`.
- `src/farmbench/engine/scoring.ts:1422+` (`bankruptcyReason`) is the single authority also used by `isBankrupt` (`:766-768`) and the facade.
- Live call sites pass no explicit outcome: `src/farmbench/runner/scripted.ts:996,1355` call `scoreFarmRun(run.state, session.run.state)` → default `completed` → **holding basis**; `src/farmbench/season/attempt.ts:581` passes a derived `farmOutcome`, so a clean season also resolves to `completed`.

## Observed effect

- A **bankrupt** terminal state is forced to `forced` regardless of a caller's `completed` flag (`:974-977`) — the haircut applies once.
- A **solvent** agent that liquidates every holding on the last tick and finishes as `completed` is scored on the holding mark. When all assets are already cash this is numerically equivalent (cash is at par in both bases), so no uplift arises from the liquidation itself; but the code does not detect a terminal liquidation event at all — there is no `liquidationDay` field on state consumed by `scoreFarmRun`. `liquidationWindowOpen` (`:1261-1281`) exists but is only used by `terminalNavAssessment`, whose only live entry point is `terminalSettlementPayout` (see [no-clawback-gap.md](no-clawback-gap.md)).
- The doc's named proof `terminalLiquidationBeatsHolding` (`scoring.ts:1402-1418`) has **no callers**; the property is delivered instead by the basis selection plus the haircut table.

## Classification

| Check | Class |
|---|---|
| Bankruptcy forces forced basis; one haircut per bucket | guarded |
| Terminal-liquidation detection in `scoreFarmRun` | absent (no liquidation-day input) |
| `terminalLiquidationBeatsHolding` as a live proof | absent from call graph |

**Runtime probe:** not run.

# Stage 8 — Profit, invariants and repeatability (vole)

Scope: reconcile a fixed-seed year through control cost against avoided damage, test a second season, and report technical support and economics separately. Evidence class: `source-verified` mechanics; no runtime run for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cost path | `wildlife.ts:618-621,645-657` | source-verified | acre-scaled cost posted once |
| Benefit path | `wildlife.ts:465-487` → `agronomy.ts:1153,588-589` | source-verified | damage reduction reaches persisted crop quality |
| Totals parity | `wildlife.ts:344-345,381-388,684-689` | source-verified | per-acre and whole-field figures both published |
| Invariants | `state/invariants.ts`; `accountBalanceCents` | source-verified | cash reconciled from ledger |
| Tick durability | `tick.ts#runTick`; `field.wildlife` persisted | source-verified | no wildlife clearing; runtime survival not probed |
| Repeat season | `wildlifePressure` determinism, `controlEfficacy` day-based decay | source-verified | replayable by construction |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted reference results are dated, not entity economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `install_wildlife_control` / `scout_wildlife` / `get_wildlife_status` |
| Registration / availability | as in Stages 1 and 5 |
| Handler | `tools/registry/wildlife.ts:35,118,158` |
| Engine mutation | cost/control/observation writes, validated by guards |
| Scheduler/Night caller | damage applied during crop completion (`agronomy.ts:1153`) |
| Persisted state / invariants | seam and ledger survive normal tick code; no fixed-seed snapshot run |
| Observation / alert | cost/threshold/totals/payback visible in install result and status |
| Ledger/NAV settlement | one `crop_protection`/`cash` posting per install; benefit realized via harvest sale |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific arithmetic (source-derived, not a run)

A 40-acre `rodent_control` install costs 56,000c. At pressure `p = 0.60`, avoided damage share before suppression is `min(0.18, 0.60×0.05) = 0.03`; with efficacy 0.62 the suppressed share is ≈0.0186 of crop value per acre (≈1,860c/acre at 100,000c/acre). Whether 40 acres of avoided loss exceeds 56,000c depends on realized harvest settlement, which was not executed. No entity-profitability claim is made.

## Findings

WLD-vole-01/02 remain open as spec drift; WLD-vole-04 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (requires operator authorization): fixed-seed 365-day run with a justified vole control yields higher harvested-lot revenue than an unscouted control run, with intact invariants.
- Negative: enforced below-threshold install leaves cash unchanged; unscouted run keeps factor 1.
- Probe status: **not run**; technical support source-verified, economic viability **not established**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-vole-01`. No runtime provider or full suite was run.

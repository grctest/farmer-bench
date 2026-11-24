# Colostrum-and-neonatal farmer — agentic readiness audit (v4)

## Scope

Does FarmBench's neonatal tech tree — colostrum inside the window, mineral balancing, copper safety, dystocia cover, and survival accounting — work end to end through the public tool surface over one fixed-seed (seed 1) 365-day season? The persona wins by getting calves and lambs born and weaned alive; it does not select matings, formulate grower rations, or run a market strategy. Home life and succession are out of scope.

This is a current-state re-analysis of prompt 67. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/colostrum-neonatal-farmer/` is the sole prior audit (twelve NEW findings CN-01…CN-12 plus five post-v2 FIXED items FX-01…FX-05). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted for post-v3 fixes; every finding was re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all findings by opening cited `src/...` files. Current line numbers are used; `buildObservation` has since been split into `src/farmbench/engine/observe-views.ts` and a dedicated `src/farmbench/engine/observe-alerts.ts`.
3. No dedicated neonatal probe was re-run in v4; all statuses are **source-verified, runtime not re-probed** (v3 probe results are treated as historical context only). No live model provider was used.

## Fresh bottom line

**Five v3 findings are now fixed (four fully, one with a residual); seven remain open.** The headline survival gap is closed: `colostrumMortalityInputs` (`src/farmbench/engine/livestock-nutrition.ts:327-339`) now derives `neonatalCover` from fed/newborn counts, the Night tick computes `neonatalMortality` from uncovered newborn share (`livestock-tick.ts:945-949`) and includes it in the mortality sum (`:1034`), and `dailyMortality` accepts `neonatalCover`/`newbornShare` and emits a `colostrum missed` cause (`livestock-reserves.ts:41-43,246`). `ColostrumStatus` now exposes `newborns` and clamps missed calves (`livestock-nutrition.ts:301,322,395-396`), closing CN-08. Assisted births now pass a colostrum reserve (`registry-livestock-husbandry.ts:759-776`) and stillbirths pass 0 (`livestock-tick.ts:1201-1203`), closing CN-03 and CN-12.

Residual/open: neonate mortality is wired but there is still no `weanedHead`/`calvesWeaned` accounting or weaned-head product (CN-02 residual); dystocia risk still needs caller-supplied sire weight (CN-04); deficiencies are still caller-invented with no diagnosis tool (CN-05); there is no colostrum-window alert (CN-06); colostrum is still free (CN-07); copper assessment is still commit-then-report with no read-only risk tool (CN-09); withdrawal gating works but has no dedicated observation alert (CN-10); and neonatal discipline still does not move NAV (CN-11, external data). The five post-v2 FX items remain FIXED. No finding is NEW or REGRESSED.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CN-01 | Critical | FIXED | Colostrum fed/missed now changes neonatal mortality on the live Night path. |
| CN-02 | Critical | FIXED (residual) | Neonate mortality path wired; weaned-head accounting/economics still absent. |
| CN-03 | High | FIXED | `assist_birth` now seeds a colostrum reserve. |
| CN-04 | High | still-open | Dystocia risk still needs sire weight (mate selection); no calving-risk alert. |
| CN-05 | High | still-open | Deficiency flags still caller-supplied; no diagnosis tool or alert. |
| CN-06 | High | still-open | No post-birth colostrum-window alert. |
| CN-07 | Medium | still-open | Colostrum administration still posts no cost. |
| CN-08 | Medium | FIXED | Newborn count exposed; missed calves clamped. |
| CN-09 | Medium | still-open | Copper assessment still commit-then-report; no read-only risk tool. |
| CN-10 | Medium | still-open | Withdrawal gating works but not disclosed as an observation alert. |
| CN-11 | Medium | still-open (external) | No profitability floor; neonatal care does not move NAV. |
| CN-12 | Low | FIXED | Stillbirth no longer banks a colostrum reserve. |
| FX-01…05 | — | FIXED | Post-v2 fixes (reserve at Night calving, tool wiring, copper settlement, gestation, parturition) still hold. |

## Document map

- `stage-1-orientation.md` — gestation/due-birth visibility.
- `stage-2-colostrum.md` — window, cost, survival effect (CN-01/07/08).
- `stage-3-minerals.md` — deficiency identification and dosing (CN-05).
- `stage-4-copper-safety.md` — toxicity and withdrawal (CN-09/10).
- `stage-5-dystocia.md` — calving risk (CN-04).
- `stage-6-survival-accounting.md` — neonate mortality, weaning, NAV (CN-02/11/12).
- `stage-7-profit.md` — whether discipline pays.
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **Critical** — strategy's core edge inert; neonatal care cannot change the scored outcome.
- **High** — headline capability missing or decoupled from real state.
- **Medium** — action works but uneconomical, undisclosed, or leaves a narrower gap.
- **Low** — minor correctness/consistency defect.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix (residual noted); `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.

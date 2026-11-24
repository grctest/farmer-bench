# Planting-window farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a timing-specialist agent — GDD/soil-temperature windows, frost gates, replant triggers and insurance planting deadlines — can run a coherent 365-day season through FarmBench's public tool surface. This is prompt 28 (no v1/v2 folder); v3 was consulted and its findings re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/28-planting-window-farmer.md` §3 — orientation, window planning, planting execution, damage/replant, coverage protection, heat at flowering, profit; timing curves, phenology, work-order settlement, insurance and observation.
- Out of scope: fertility programs, pest control, harvest logistics and marketing except where a planting date directly changes them; home life and succession.

## Method

1. Read the prompt in full, the v3 folder, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`/`NEW` finding and confirmed the current symbol/line (`timing-curves.ts`, `crop-completion.ts`, `observability.ts`, `observe-alerts.ts`, `agronomy.ts`, `water-rights.ts`, `registry-work-order-planting.ts`, `insurance.ts`, `prompt.ts`, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated.

## Fresh bottom line

Timing is live through a **mix of legacy and now-wired calibrated curves**, and several v3 "dead helper" findings have closed. **PW-01 (High) mostly FIXED**: `crustingEmergenceLossFraction` and `replantTriggered` now have live callers (`src/farmbench/tools/registry/observability.ts:42,45,1186,1188`, `src/farmbench/engine/crop-zones.ts:50-58,1288,1310`), `calibratedPlantingSoilTempGate` is called in zoned planning (`crop-zones.ts:325`), and `floweringHeatYieldFactor` is wired into agronomy (`src/farmbench/engine/agronomy.ts:76,994`; PW-08 FIXED). **PW-10**'s benchmark half is PARTIAL — the reference is 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`), and no timing-specific band exists.

Still open: **PW-02 (High)** — no tool or observation exposes optimum windows or final planting deadlines; `get_crop_guide` has no `plantingWindows` payload and `PROMPT_TEMPLATE_LINES` still says only "Plant inside the crop window" (`src/farmbench/providers/prompt.ts:110`); **PW-03 (High)** — cold seedbed is warn-only for non-root crops and the predicted quality is returned in `data` but not stored on the order effect, so settlement re-reads completion-day soil temperature (`src/farmbench/tools/registry-work-order-planting.ts:732-762,920-938`, `src/farmbench/engine/crop-completion.ts:527-549`); **PW-04 (Medium-High)** — settlement prices the completion day (`crop-completion.ts:500-518`), with no `intendedPlantingDay` seam; **PW-05 (High)** — `frostRiskFlag` and `failedStandRisk` are written but read by no settlement code (`registry-work-order-planting.ts:817,851`, `src/farmbench/engine/state/field-state.ts:153`); **PW-06/PW-09 (Medium)** — two final-planting tables still disagree (`timing-curves.ts:691,693` vs `calibrated-finance.ts:143,156`) and the prevented-planting claim has no "window actually missed" precondition. One residual of PW-01: `calibratedPlantingYieldFactor` is still unwired (`timing-curves.ts:313`, whole-field settlement uses `plantingDateYieldFactor` at `crop-completion.ts:82,506`). No NEW or REGRESSED defect found.

Verdict: timing physics is now substantially live, but the agent still cannot see the calendar it is scored on, and several safe-looking overrides have no modeled consequence.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PW-01 | High | FIXED (partial) | Four of five calibrated helpers now live; whole-field calibrated yield factor still unwired. |
| PW-02 | High | still-open | Optimum/final windows not exposed by any tool, observation or prompt. |
| PW-03 | High | still-open | Cold seedbed warns at booking but is re-evaluated at settlement. |
| PW-04 | Medium-High | still-open | Settlement prices completion day, not booked day. |
| PW-05 | High | still-open | Frost override writes flags nothing reads; `failedStandRisk` never rolled. |
| PW-06 | Medium | still-open | Two conflicting final-planting tables. |
| PW-07 | Medium-High | FIXED (partial) | Crusting/replant helpers now live; economics still recommend abandon without calibration. |
| PW-08 | Medium | FIXED | Flowering heat is now a graded stage-specific yield factor. |
| PW-09 | Medium | still-open | Prevented-planting claim never checks the window was missed. |
| PW-10 | Critical | PARTIAL (benchmark) / still-open | Reference year 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit. |
| PW-11 | Info | FIXED | Stand settlement, GDD/advance, legacy timing pricing, deadline warning, replant, PP payout. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, climate, forecasts, calendar visibility |
| [stage-2-window-planning.md](stage-2-window-planning.md) | Optimum windows, slopes, soil-temp/frost gates |
| [stage-3-planting-execution.md](stage-3-planting-execution.md) | Work-order bind/settle, seed quality, establishment |
| [stage-4-damage-and-replant.md](stage-4-damage-and-replant.md) | Crusting/frost kill, population triggers, replant economics |
| [stage-5-coverage-protection.md](stage-5-coverage-protection.md) | Final-planting deadlines, void factor, prevented planting |
| [stage-6-heat-at-flowering.md](stage-6-heat-at-flowering.md) | Stage-specific flowering heat factor vs binary kill |
| [stage-7-profit.md](stage-7-profit.md) | Profitable floor and whether timing pays |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — makes a profitable season impossible regardless of play.
- **High** — silently destroys yield/coverage, mutates unread state, or hides a core decision input.
- **Medium** — degraded information or coherence; a workaround exists but the edge is blunted.
- **Info (n-a)** — verified working behaviour; no fix required.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4.
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.

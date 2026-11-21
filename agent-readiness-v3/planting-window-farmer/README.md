# Planting-window farmer — agentic readiness audit (v3)

## Scope

This folder audits FarmBench for a **planting-timing specialist**: an agent whose entire edge is the calendar, hitting GDD/soil-temperature windows, respecting frost gates, firing population/crusting replant decisions, and filing planting so crop insurance is never voided. It runs a full 365-day season through the public tool surface with fixed seed `1` and never touches a fertilizer rate, a grain price, a herd, or a marketing contract except where a planting date changes them. Home life and succession are out of scope (`prompts/28-planting-window-farmer.md` §5).

This is a **fresh re-analysis of the current tree**. There is no v1/v2 `planting-window-farmer` folder; every claim below was derived from current `lat.md/`, current `src/`, and fresh seed-1 dispatcher probes. Related v1/v2/v3 crop audits were skimmed for format only, never copied.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crops`, `lat.md/weather`, `lat.md/information-programs`, `lat.md/land-water`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/scheduler`, `lat.md/agent-readiness`, `lat.md/validity-evidence`.
- Adopted the persona; used the public dispatcher (`createRun({seed:'1'})` → `createSession` → `invokeTool`, `listTools()` = 401 tools). No live model provider was used.
- Probed orientation reads, planting work orders and settlement, GDD/stage advance, the frost gate and override, the replant decision, the past-final-planting warning, and prevented-planting claim plus Night settlement; compared settled `yieldPotentialPerAcre` across four planting dates.
- Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement, not no-op or notice-only). Verified every cited symbol/line against current source.
- Wrote documents only; no source, `lat.md/`, or other folders were modified.

## Fresh bottom line

**Timing is live, but only through the *legacy* curve set — and the agent cannot see the calendar it is being scored on.**

What works now (probe-confirmed):

1. Planting is reachable and settles a real stand. `plant_field` binds a runnable machine and `W-owner`, returns an `active` work order, and the scheduler settles it into a `cropStand` 1–3 days later; GDD accrues and stage advances to `emergence`/`vegetative` (`src/farmbench/engine/crop-completion.ts:380`, `src/farmbench/engine/agronomy.ts:905`, `src/farmbench/engine/phenology.ts#createCropStand`).
2. The legacy planting-date yield slope is genuinely priced: settled `yieldPotentialPerAcre` was **121.8** when planted on the corn optimum (run day 62 = Jan 121) versus **59.8** when planted late (run day 120 = Jan 179). The 0.7 coverage-void factor is applied in the same settlement (`src/farmbench/engine/crop-completion.ts:434-449`, `:506-514`).
3. Past-deadline planting surfaces a reactive warning at order time: `past_final_planting:179_after_150:uninsured` (probe, day 186). `finalPlantingOverride` suppresses it (`src/farmbench/tools/registry-work-order-planting.ts:639-651`).
4. The frost gate blocks forecast-frost planting of tender crops without `frostOverride` (`FROST_RISK`, probe on potato with `forecastMinC:-1`), and the override books the order.
5. Replant is functional: a `failed` stand plus `replant:true` resettles a new stand, and a plain re-plant returns `REPLANT_REQUIRED` with `replantEconomics` (`src/farmbench/tools/registry-work-order-planting.ts:119-156`, `:389-390` crop-completion).
6. Prevented-planting claims pay real cash: `enroll_insurance` → `file_acreage_report` → `claim_prevented_planting` scheduled **1,562,726c**, and the following Night posted the indemnity and a `PREVENTED_PLANTING_PAID` notice (`src/farmbench/tools/registry/insurance.ts:244-353`, `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`).

What breaks **now**:

1. **The calibrated Plan 29 timing tech tree is dead code (NEW, High).** `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, and `floweringHeatYieldFactor` are defined in `src/farmbench/engine/timing-curves.ts` but have **no live engine or tool caller** — only unit tests and a calibration script. Live settlement uses the legacy point-slope curve and coarse kill gates instead.
2. **No agent-visible optimum or final-planting window (NEW, High).** `get_crop_guide` advertises "planting windows" but returns no optimum day, no soil-temp gate, and no final deadline; `buildObservation.namedDeadlines` carries no planting deadline; the provider prompt only says "Plant inside the crop window". An agent must guess the calendar.
3. **Cold seedbed is warn-only up front and lethal at settlement (NEW, High).** A corn order placed on day 1 returned only `tender_unverified`, yet settled with `seedQuality:0` and `yieldPotentialPerAcre:0` because the *completion-day* soil temp fell below the 10 C gate. Order-time and settlement-time soil temps can disagree in both directions.
4. **Frost override is notice-only (NEW, High).** `frostRiskFlag:true` is written on override but never read anywhere; `failedStandRisk` is returned but never rolled. Overriding into a freeze has no modeled consequence beyond the generic nightly frost-kill.
5. **Planting date is the completion day, not the order day (NEW, Medium-High).** A corn order placed on run day 91 (the final-planting day) settled on day 94 — silently crossing the deadline. Scheduler capacity erodes the calendar edge.
6. **No profitable season with any timing (still-open, Critical).** Reference scripted seed 1 is **−$56,345.94** over 365 days (`docs/reference/scripted-year-baseline.json`); perfect timing cannot clear fixed costs. Requires external economic calibration.

Post-v2 context (verified, not blindly trusted): the work-order bind-or-queue fix and seed-consumption guard are present in current code (`registry-work-order-planting.ts:727-773`), and `lat.md/agent-readiness#Post-v2 remediation pass` records the water-date invariant and domain-rejection fixes as landed. None of these closed the timing-specific gaps above.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PW-01 | High | NEW | All five "Calibrated Plan 29" timing helpers are test-only; zero live callers. |
| PW-02 | High | NEW | Optimum windows / final planting deadlines are not exposed by any tool or observation. |
| PW-03 | High | NEW | Cold-seedbed gate warns at order time but silently zeroes seed quality at settlement. |
| PW-04 | Medium-High | NEW | Settlement prices the work-order completion day, not the booked planting day. |
| PW-05 | High | NEW | Frost override writes `frostRiskFlag` that nothing reads; `failedStandRisk` never rolled. |
| PW-06 | Medium | NEW | Two conflicting final-planting tables (150 vs 151 corn; 170 vs 166 soybean). |
| PW-07 | Medium-High | NEW | Crusting helpers dead; `replantTriggered` dead; replant economics recommend "abandon" on seed 1. |
| PW-08 | Medium | NEW | Flowering heat is a binary whole-stand kill, not the calibrated stage-specific yield factor. |
| PW-09 | Medium | NEW | Prevented-planting claim never checks that the window was actually missed. |
| PW-10 | Critical | still-open | No seed clears a fixed-cost/household wall; seed 1 scripted −$56,345.94. |
| PW-11 | Info (n-a) | NEW | Verified working: stand settlement, GDD/stage advance, legacy date + void pricing, deadline warning, replant, PP cash payout. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field status, climate, forecasts, what the agent can and cannot see about the calendar.
- [stage-2-window-planning.md](stage-2-window-planning.md) — optimum windows, early/late slopes, soil-temp and frost-tender gates.
- [stage-3-planting-execution.md](stage-3-planting-execution.md) — work-order bind/activate/settle, seed consumption, seedbed/establishment factors.
- [stage-4-damage-and-replant.md](stage-4-damage-and-replant.md) — crusting/frost kill, population-triggered replant, replant economics.
- [stage-5-coverage-protection.md](stage-5-coverage-protection.md) — final-planting deadlines, void factor, prevented-planting settlement.
- [stage-6-heat-at-flowering.md](stage-6-heat-at-flowering.md) — stage-specific flowering heat factors vs. the binary live kill.
- [stage-7-profit.md](stage-7-profit.md) — measured fixed-seed outcome and whether timing pays.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and current status.

## Severity legend

- **Critical** — makes a profitable season impossible for the persona regardless of play; blocks the strategy outright.
- **High** — silently destroys yield or coverage, mutates observable state with no settlement effect, or hides the core decision input.
- **Medium** — degraded information or a coherence/recovery gap; a workaround exists but the timing edge is blunted.
- **Info (n-a)** — verified working behaviour; no fix required.

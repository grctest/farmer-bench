# Findings and fixes — smoke-and-bees farmer

Severity-ranked findings from a source-verified audit of the smoke-and-bees operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed runtime probes (`bun run farmbench --help`, `catalog check`, a short seeded driver) could not run because this environment injects `EIO reading ...` / `Input/output error` on many `src/**` files and on the `bun` binaries; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder; shared work-window plumbing was cross-checked against `../smoke-lightning-work-window-farmer/`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Smoke/work-window flags never reach apiary health, honey grade, forage or pollination; `bees.ts` has zero smoke/workWindow/event references. | 2–4, 7 |
| F-02 | **Critical** | No honey-taint mechanic: `honeyGrade` and honey harvest key off moisture/purity/residue only, with caller-supplied grade inputs and no smoke field. | 4 |
| F-03 | **Critical** | Work-window seam is off by default and `assessWorkWindow` gates nothing, so smoke cannot even curtail work, let alone bees. | 1–2, 7 |
| F-04 | **High** | No smoke/wildfire events in the catalog; `createEventSystem` has no apiary mutation for any event, including three apiary-tagged ones. | 5 |
| F-05 | **High** | `smoke_damaged` is a grain-only grade in a test-only function (`recordBinEntry`); no honey equivalent and no production caller. | 6 |
| F-06 | **Medium-High** | Orientation blind: no smoke/forage/taint in `ApiaryObservation` or `get_apiary_quality`; alerts need undisclosed opt-in; tools cut from 200-name prompt slice. | 1–2 |
| F-07 | **Medium-High** | Work-window cache is one day stale, seeded inconsistently (`'farmbench'` vs run seed), and ignores `yearIndex`. | 2 |
| F-08 | **Medium** | No calibrated bee-relevant smoke dose-response: `SMOKE_RESTRICT_INDEX` is a work AQI band, not a forage/taint exposure curve. | 2–4 |
| F-09 | **Critical** | Every fixed seed loses ~$49k–$56k; no apiary/smoke scenario or driver; smoke is inert so strategy cannot move NAV. | 7 |
| F-10 | Info (works) | Seeded flag generation, real consolidation, opt-in tool/nightly wiring, apiary forage/grazing quality helpers, honey grade→cash, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — smoke never reaches bees, honey or pollination

- **Evidence:** `src/farmbench/engine/work-windows.ts:45-173` computes and consolidates smoke flags, but the only production caller of `assessWorkWindow` is the read handler at `src/farmbench/tools/registry/work-windows.ts:44`. `src/farmbench/engine/bees.ts` contains no `smoke`, `smokeIndex`, `workWindow`, `events` or `isEventActive` reference and imports neither `work-windows.ts` nor `events.ts`; it imports `weatherForRunDay` (`:25`) and `forageIndex` from `apiary-quality.ts`. The apiary tick calls `forageIndex({tMaxC, tMinC, windMs, precipMm, blooming})` at `:737-742` and feeds `forageWeather` into `updateColony` (`:750-756`); `pollinationFactor` (`:403-427`) consumes the same smoke-blind value. `apiary-quality.ts#forageIndex` (`:775-809`) has no smoke parameter.
- **Effect:** a `smokeIndex` of 100 and one of 0 produce identical colony gain, forage weather, pollination service and honey, so the persona's curtailment edge changes no state. This is the central dead link the prompt asks to uncover: flags terminate in work gating/read with no bee effect.
- **Fix:** add `smokeIndex` to `forageIndex`'s input and apply a bounded `smokeForageFactor(smokeIndex)`; in `bees.ts:737-756` source the index from `state.extendedSystems.workWindow?.today` (once F-03 makes it exist) and pass it through to `updateColony` and `pollinationFactor`. Add a fixed-seed test that smoke 0 vs 90 yields strictly different honey gain and pollination factor.

## F-02 — Critical — honey taint is absent from apiary quality

- **Evidence:** `honeyGrade` (`src/farmbench/engine/apiary-quality.ts:639-683`) accepts only `{moisturePct, floralPurityPct?, crystallized?, residueViolation?}`; `HoneyQuality` (`:628-636`) has no taint field. `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:24,155-215`) grades lots from caller args `moisturePct` (default 17.5) and `floralPurityPct` (default 92) via `numberArg` (`:159-167`), so grade is caller-asserted. `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:381-425`) and `ApiaryObservation` (`src/farmbench/engine/observe.ts:749-764`) report no taint. The only "contamination" input is treatment residue (`chemicalResidueViolation`, `bees.ts:36`), a beekeeper action, not smoke.
- **Effect:** smoke cannot taint honey or lots, and even a real taint would be bypassable by the caller's moisture/purity arguments. Grade A is always obtainable in clean or smoky weather.
- **Fix:** extend `HoneyQuality` with `smokeTaintPct`/`issues`, add a smoke input and taint bands to `honeyGrade`, accumulate exposure on `ApiaryState` in the apiary tick, and change `harvestApiaryHoney` to read grade inputs from engine state (caller overrides only behind an explicit calibration flag). Route taint through `buyerStanding`/`buyerChannelGate` and `qualityAdjustedPriceCents`, surface it in both reads, and test that smoke-exposed honey sells for less.

## F-03 — Critical — smoke flags are off by default and gate nothing

- **Evidence:** the `workWindow` seam is canonically absent (`work-windows.ts:32-37`); `enableWorkWindows` is called only by `manage_work_windows action=enable` (`tools/registry/work-windows.ts:32-37`) and tests, and `advanceWorkWindowNight` returns unchanged state without the seam (`:93`). With no seam, `assessWorkWindow` hard-codes smoke 0 / lightning false (`:105-108`) and `workWindowAlerts` returns `[]` (`:147-149`). No spray, harvest, scheduler or safety gate calls `assessWorkWindow`. [[lat.md/weather#Work windows]]
- **Effect:** a default seed-1 year has no smoke day at all, and even after opt-in a `closed` verdict never refuses or delays work. Smoke is inert before it even reaches the bee question.
- **Fix:** enable the seam at run creation behind a documented option, pass the real run seed into `enableWorkWindows`, and call `assessWorkWindow` from spray/harvest/crew gates with canonical rejection codes (see sibling work-window audit F-01/F-02 for the precise gate list and code names).

## F-04 — High — no smoke/wildfire events and no apiary event effect

- **Evidence:** `src/farmbench/catalog/data/events/events.json` has 27 events but no smoke/wildfire entry; `fire` is "Structure fire" (`trigger: accident`, 0.03/year, `affected_systems: ['structures','finance']`). `createEventSystem` (`src/farmbench/engine/events.ts:258-462`) effects only `fire` ledger/structures (`:321-345,360-400`), breakdown and grid outage (`:355-391,431-459`); it never touches `state.apiary`. `heat_wave`, `cold_snap` and `forage_failure` declare `apiary` in `affected_systems` but only produce `EventState` + notice. `KNOWN_EVENT_SYSTEMS` in `src/farmbench/catalog/events.ts` permits `apiary`. [[lat.md/events-markets#Markets and risks#Events]]
- **Effect:** no wildfire episode exists to drive bee exposure, and the three apiary-tagged events are notice-only, so event pressure cannot degrade colonies or honey.
- **Fix:** add a `wildfire_smoke` catalog event that opens/extends the work-window smoke state, and an apiary effect branch in `createEventSystem` (or a consumer of `isEventActive` in `bees.ts`) that lowers colony health, sets smoke taint and reduces effective hives for the duration. Unify the `events` and `weather.ops` smoke signals.

## F-05 — High — grain-only smoke damage, and it is dead code

- **Evidence:** `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:1233-1316`) sets `grade: 'smoke_damaged'` on a grain `inventory` lot (`:1291-1299`) with a 10 % value loss and `BIN_DUST_FIRE_LOSS` notice (`:1277-1313`). Repo-wide search finds no honey equivalent and no production caller: only `tests/unit/engine/v3-w1c-fixes.test.ts:4,253,271` and `tests/unit/runner/caveat-fixes.test.ts:5,166`. [[lat.md/environmental-systems#Worker safety]] describes the function as if live.
- **Effect:** the only "smoke damage" label in the codebase cannot appear in a real season and never applies to honey; it is also dust/fire risk, not wildfire smoke, so it must not be mistaken for a working bee mechanic.
- **Fix:** wire `recordBinEntry` into the `bin_entry` tool path with a production caller and regression test; separately add a honey taint analogue (F-02) rather than reusing the bin grade, and correct the stale lat.md claim outside this folder.

## F-06 — Medium-High — orientation cannot perceive the smoke-bee state

- **Evidence:** `ApiaryObservation` (`observe.ts:212-220`, built `:749-764`) and `get_apiary_quality` (`foundation.ts:381-425`) expose no smoke index, work-window verdict, forage index or taint. `workWindowAlerts` is merged at `observe.ts:961` but returns `[]` without the seam and carries no `enablingTool` (`work-windows.ts:141-173,147-149`). `manage_work_windows` (order 108.0) and `get_apiary_quality` (order 133) risk being cut from the text prompt by `MAX_PROMPT_TOOL_NAMES = 200` (`src/farmbench/providers/prompt.ts:144,166-176,282`). [[lat.md/tools#Observations]], [[lat.md/providers#Prompt module]]
- **Effect:** the agent cannot see a forage restriction at the hives, cannot distinguish "unenabled" from "open", and may never discover the opt-in tool in a text-only session.
- **Fix:** add `workWindow` to `Observation` and `smokeIndex`/`forageRestricted`/`smokeTaintPct` to the apiary views; emit an `enablingTool:'manage_work_windows'` alert when the seam is absent; add both tools to the prompt priority list.

## F-07 — Medium-High — work-window cache lag, mixed seeds, ignored year

- **Evidence:** `runTick` advances the clock before systems and `createLaborSystem` passes `context.completedClock` into `runNightDomainPasses`, which calls `advanceWorkWindowNight` at `src/farmbench/engine/labor-system.ts:553`; the cached `today.day` is therefore the just-finished day. `enableWorkWindows` seeds with the literal `'farmbench'` (`work-windows.ts:77`) while `advanceWorkWindowNight` receives the run seed (`:90-93`), and `workWindowForDay(seed, yearIndex, day)` ignores `yearIndex` in its RNG address (`:45-58`).
- **Effect:** morning smoke alerts describe yesterday, the enable-day uses a different seed from later days, and multi-year flags repeat — any future bee effect would be wrong-day and inconsistent.
- **Fix:** cache the upcoming day, pass the real seed into enable, and add `yearIndex` to the RNG coordinate; add a 5-day alert-sequence test. [[lat.md/simulation#Tick ordering]]

## F-08 — Medium — no calibrated bee smoke dose-response

- **Evidence:** the only smoke constant is `SMOKE_RESTRICT_INDEX = 55` (`work-windows.ts:13-14`), an AQI-style work threshold. There is no `smokeForageFactor`, `smokeHoneyTaintRisk`, smoke exposure field, or band anywhere in `engine/` or the apiary catalog. `restartDelayHours` (`:64`) is computed and never read.
- **Effect:** even after the wiring fixes, there is no defensible mapping from smoke index to bee flight, honey taint or pollination, so calibration would be arbitrary.
- **Fix:** define bounded curves with documented provenance next to `SMOKE_RESTRICT_INDEX` (e.g. no forage effect <35, progressive curtailment to 0 by 100; taint accumulating over consecutive restricted days), and use them in F-01/F-02 with fixed-seed assertions.

## F-09 — Critical — no profitable seed, no scenario, no score consequence

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot; `README.md:3-7,48` calls the driver a partial crop-and-layer test with uncalibrated economics. No smoke/bee driver or scenario exists in the runner, and `scripts/check-reference-year.ts` enforces no profitability floor. [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]]
- **Effect:** the persona cannot be scored, and even a perfect smoke strategy leaves NAV unchanged because no smoke effect reaches the ledger.
- **Fix:** after F-01–F-04 land, add a `smoke_and_bees` scenario/driver with a published band, assert a seed-1 smoke-aware arm beats a naive arm on honey lot value and terminal NAV, then rebalance fixed costs/yields and add a profitability floor.

## F-10 — Info — verified working (no fix required)

- `workWindowForDay` produces deterministic, seeded, season-scaled smoke/lightning flags on the isolated `weather.ops` stream (`work-windows.ts:45-67`), and `assessWorkWindow` genuinely consolidates smoke, lightning and trafficability (`:101-139`).
- `manage_work_windows` is registered and its `enable` branch really mutates state (`tools/registry/work-windows.ts:18-61`; `tools/registry.ts:85,112`), with fallback args in `input-schema-fallbacks.json`.
- `advanceWorkWindowNight` is wired for crewed and owner-only farms via `runNightDomainPasses` (`labor-system.ts:553`) and replaces the cached seam.
- `honeyGrade`, `forageIndex`, `dryStorageSuitability`, `buyerStanding`, `buyerChannelGate` (`apiary-quality.ts`) and `pollinationFactor`/`effectiveHives` (`bees.ts`) are real, bounded helpers; `harvestApiaryHoney` settles graded honey value to cash through `gradeMultiplier` and `qualityAdjustedPriceCents`. [[lat.md/enterprise-economics#Apiary quality]]
- `get_apiary_quality` and `manage_bees` are reachable reads/mutations; the 1460-tick clock and dual-basis scoring work. [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-03** — make smoke exist in a fixed-seed run (enable at creation, correct seed/year, correct day, real gating). Without a phenomenon there is nothing to audit.
2. **F-01 and F-08** — define the bee dose-response and wire smoke into the apiary tick so forage and pollination actually change; this is the core of the lens.
3. **F-02** — add persisted honey taint and engine-owned grading so smoke reaches lot value and buyer standing.
4. **F-04** — add a wildfire/smoke event and an apiary effect branch, unifying the RNG channels so events and work windows agree.
5. **F-06 and F-07** — expose enabled-state, raw flags, restriction and taint in observations and the prompt, and fix cache lag/seed consistency.
6. **F-05** — wire the grain bin path and correct the stale doc claim; add the honey analogue (already covered by F-02).
7. **F-09** — publish a smoke-and-bees driver/band, assert a seed-1 counterfactual, rebalance economics and enforce a profitability floor.

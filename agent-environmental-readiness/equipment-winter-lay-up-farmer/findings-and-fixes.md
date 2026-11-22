# Findings and fixes — equipment winter-lay-up farmer

Severity-ranked findings from a source-verified audit of the winter-lay-up loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the tool registries, the dispatcher surface, work orders, and the simulation wiring; the committed `docs/reference/scripted-year-baseline.json` supplies profit evidence. Intended fixed-seed probes could not run (`bun` absent from `PATH`, EIO on `/workspace/.tools/bun`, `error loading current directory` from `/home/opencode/bun`, and injected `EIO`/`FileSystem.stat` failures on many `src/**` files); no live model provider was used. Cross-references point to the stage documents in this folder and to the sibling [[agent-environmental-readiness/cold-start-machinery-farmer]].

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `applyMachineLayUp` is `realism_v1`-only; the default `standard` benchmark is a byte-identical no-op. | 3, 7 |
| F-02 | **Critical** | `laidUp` is write-only: no protection, no damage avoided, no enforcement — a paid flag plus a notice. | 4–6 |
| F-03 | **Critical** | No lay-up tool, schema key, or dispatcher route; the $85 charge is automatic and unchosen. | 1, 3 |
| F-04 | **High** | Lay-up status/freeze signal absent from `get_machinery_status` and `buildObservation`; notice has no enabling tool. | 1, 2 |
| F-05 | **High** | `isFreezingSeason` is calendar-only, untooled, and misaligned with the crop-year months; no observable deadline. | 2 |
| F-06 | Medium-High | No idle cold-exposure model; `coldStartFailureRisk`/`winterisationDue` are dead; live cold term is +5% only while working. | 4, 5 |
| F-07 | Medium | Flat uncalibrated $85 cost, no solvency guard, and `laidUp` never resets across crop years. | 3, 6 |
| F-08 | Medium | Cost settles to cash/repairs but there is no damage-avoided reconciliation; NAV strictly worse. | 6 |
| F-09 | **Critical** | No fixed seed is profitable; no lay-up scenario/driver and no test coverage. | 7 |
| F-10 | Info (works) | Tick wiring, idempotent ledger posting, notice emission, winter-fuel path, capped notices, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — lay-up is opt-in ruleset code, absent from the default benchmark

- **Evidence:** `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:807-865`) begins `if (state.runConfig?.rulesetId !== 'realism_v1') return state;` (`:808`); the source comment at `:783` says "Standard is a byte-identical no-op." Its caller is Night-gated at `:216-220`. The machinery system itself *does* run in `standard` (`src/farmbench/engine/tick.ts:27`, `src/farmbench/engine/systems.ts#standardSystemNames:119-140`), so the gap is the inner ruleset guard, not a missing system.
- **Effect:** the published reference year uses `"ruleset": "standard"` (`docs/reference/scripted-year-baseline.json`), so the entire lay-up tech tree is inert in the configuration the benchmark actually reports. [[lat.md/architecture#Rulesets and comparability]]
- **Fix:** promote lay-up to a cross-ruleset mechanic (gate on an explicit machine/tool action, not `rulesetId`), or at minimum expose a read tool that states the ruleset prerequisite. Keep the standard/realism byte-identity contract only for genuinely spatial/cohort seams. Add a `standard`-ruleset test that lays up a machine and asserts `laidUp === true` plus a ledger posting.

## F-02 — Critical — `laidUp` is a write-only flag; lay-up is notice-only

- **Evidence:** `laidUp`/`layUpYearIndex`/`layUpDay` occur only in the type declaration (`src/farmbench/engine/state/land-state.ts:71-80`), the guard/write in `applyMachineLayUp` (`machinery-system.ts:812,844-846`), and comments at `:783`. No consumer, invariant, settlement path, or test reads them. `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:642-648`) is imported only by `tests/unit/engine/machinery-09-gaps.test.ts:19,376-378`; `winterisationDue` (`src/farmbench/engine/calibration.ts:157-166`) has no callers at all.
- **Effect:** a stored machine and a neglected machine are behaviourally identical on every later tick. Lay-up emits `MACHINE_LAID_UP` (`:850-862`) and charges $85 (`:820-837`) but protects nothing. This is precisely the notice-only outcome the audit was designed to uncover.
- **Fix:** add a Night cold-exposure consequence for unstored machines (bounded condition loss / spring-start failure), gated on `laidUp && layUpYearIndex === currentYear`, modelled on `burstPipeOutcome`/`applyWinteriseCompletion` (`src/farmbench/engine/water-rights.ts:572-585,609-633`). Wire `coldStartFailureRisk` into that path. Add a state invariant and a seeded stored-vs-unstored NAV/condition test.

## F-03 — Critical — no tool/schema/route; the charge is automatic

- **Evidence:** `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:144`) contains no lay-up action (it lists `get_machinery_status`, buy/sell/lease, auction/repair, `schedule_maintenance` at `:547-589`, `calibrate_equipment`/`refuel` from `machinery-logistics.ts`, contractor tools, `refuel_generator`). `src/farmbench/tools/input-schema-fallbacks.json` has no tool name containing `lay`, and `src/farmbench/tools/input-schema-fallbacks.ts:11-13` only exposes what that table records. `applyMachineLayUp` is called automatically from the Night branch (`machinery-system.ts:216-220`).
- **Effect:** an agent cannot decide to fog/store, cannot time the action before the freeze, cannot preview it (`DRY_RUN_DOMAINS` covers machinery tools, but this is not a tool — [[lat.md/tool-domains#Dry run]]), and cannot decline the fee. The persona's core decision is unavailable.
- **Fix:** add a `lay_up_machine` tool in the `machinery` domain with `machineId`, optional fogging/fuel detail, and `dry_run`; make it the authoritative setter of `laidUp` and poster of `MACHINE_LAY_UP_COST_CENTS`, returning `costCents`, `dueDay`, and `daysUntilFreeze`. Keep the automatic path only as an explicitly opted-in policy, and add the tool to `TOOL_ARG_KEYS_BY_NAME` / regenerate the fallback JSON.

## F-04 — High — lay-up and freeze status are not observable

- **Evidence:** `get_machinery_status` returns condition/fuel/grade fields but no lay-up fields (`registry/machinery.ts:190-216`); `buildObservation`'s return object (`src/farmbench/engine/observe.ts:1208-1338`) has no `machinery` slice; the alert assembly (`:936-969`) has no machinery/lay-up source; `noticeEnablingTool` (`:2165-2179`) has no `MACHINE_LAID_UP` case. [[lat.md/tools#Observations]]
- **Effect:** even where lay-up fires, the agent sees only a notice saying it happened, with no `enablingTool`, no stored/unstored view, and no prompt-level nudge to protect other machines.
- **Fix:** add `laidUp`, `layUpYearIndex`, `layUpDay`, and `storageStatus` to `get_machinery_status`; add `machinery` plus `layUpAlerts()` to `buildObservation`; map `MACHINE_LAID_UP` and `FUEL_GELLING_RISK` in `noticeEnablingTool`.

## F-05 — High — freeze deadline is hidden, temperature-blind, and calendar-misaligned

- **Evidence:** `isFreezingSeason(day)` is `day <= 45 || day >= 330` (`src/farmbench/engine/machinery.ts:598-600`) and has no tool/observation exposure. Day 1 = March 1 with pinned month lengths (`src/farmbench/core/calendar.ts:11-12`), so the "Dec–mid-Feb" comment does not match the window; December and most of January are excluded. `namedDeadlines` (`observe.ts:1687-1929`) has no freeze/lay-up entry. The sibling irrigation seam does publish a due day and overdue warning (`src/farmbench/engine/water-rights.ts:534,553-562`; `src/farmbench/tools/registry-work-orders.ts:1291-1349,1340`).
- **Effect:** the agent cannot know a cutoff exists or when it arrives, and the threshold it would guess is not the one the engine uses.
- **Fix:** publish `get_freeze_status` with `daysUntilFreeze`, align the window with the calendar/weather, add a `freeze:lay_up` observation deadline with `enablingTool: 'lay_up_machine'`, and wire or delete `winterisationDue` (`calibration.ts:157-166`).

## F-06 — Medium-High — cold exposure is unmodelled; the documented helper is dead

- **Evidence:** `createMachinerySystem` returns a machine unchanged when `hours <= 0` or `outOfService` (`machinery-system.ts:93`); wear is work-driven (`:146,159`), the only cold term is `COLD_START_UPSET_PCT = 0.05` added under active work (`:67,124-130`), and `applyFuelColdNotice` is notice-only (`:735-769`). `coldStartFailureRisk` (`machinery.ts:642-648`) and `winterisationDue` (`calibration.ts:157-166`) are unwired. [[lat.md/machinery-labor#Machinery wear]]
- **Effect:** neglecting lay-up is free; freezing soil also blocks the field work needed to trigger the only live cold term, so the hazard is self-suppressing.
- **Fix:** implement the cold-exposure pass in F-02 using weather-derived intensity and the published `coldStartFailureRisk` curve; make the stored/unstored condition delta observable and tested.

## F-07 — Medium — cost calibration, solvency, and year rollover

- **Evidence:** `MACHINE_LAY_UP_COST_CENTS = 8_500` is flat (`:785`); the posting (`:820-837`) has no cash check, unlike `runScheduledMaintenance` (`:898-921`); `laidUp` is never cleared anywhere in `src/`.
- **Effect:** the price bears no relation to machine value or risk, the charge can push cash negative, and a second year is not charged. [[lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
- **Fix:** derive cost from `fullConditionValueCents`/`repairQuoteCents` and machine class, add a solvency branch mirroring `:898-921`, and reset the seam at crop-year rollover with a two-year regression test.

## F-08 — Medium — settlement without benefit reconciliation

- **Evidence:** the ledger debit/credit pair is real (`:820-837`) and appears in day postings (`observe.ts:1040-1057`), but no `coldDamageAvoidedCents` or equivalent exists, and NAV is exposed at `observe.ts:1240-1245`.
- **Effect:** for a risk-neutral agent, lay-up is strictly NAV-negative; there is no report that could justify it.
- **Fix:** persist and surface cost/benefit fields after F-02 lands, add a spring reconciliation notice, and assert a positive net benefit in a seeded counterfactual before re-pricing.

## F-09 — Critical — no profit signal and no scenario/test

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 (`profitable:false` on all three); no lay-up driver/scenario exists in [[lat.md/runner-scripts#Lifecycle drivers]]; no test references `MACHINE_LAY_UP`/`laidUp`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** even a perfectly executed lay-up week cannot change the score, and there is no regression guard for the mechanic.
- **Fix:** add a `winter_lay_up` scenario/driver and a seed-1 stored-vs-control counterfactual; enforce a published profitability floor in `scripts/check-reference-year.ts` and V-gates after calibration; add integration and property tests; verify through `createRun` → `createSession` → `invokeTool` once runtime is available.

## F-10 — Info (verified working, no fix required)

- `createMachinerySystem` runs every tick in both rulesets (`src/farmbench/engine/machinery-system.ts:71-287`; `tick.ts:27`; `systems.ts:119-140`).
- Lay-up mutation is idempotent, machine-scoped, and ledger-settled where enabled (`:807-865`); the `MACHINE_LAID_UP` notice uses unique ids and lands in the capped observation list (`observe.ts:42,1006-1021`).
- Winter fuel grade is reachable and consequential (`src/farmbench/tools/registry/machinery-logistics.ts:174-395`; fallback schema `tools.refuel`; `machinery-system.ts:124-130,735-769`).
- Phase clock is 4 × 365 = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts:4-8`) and scoring is deterministic dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`). [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-01, F-03** — make lay-up available in the default ruleset and reachable through a real `lay_up_machine` tool; without this the loop cannot be played at all.
2. **F-02, F-06** — give `laidUp` a reader: model cold-soak damage and spring-start failure for unstored machines so storage protects something.
3. **F-04, F-05** — expose stored state, a freeze status/deadline, and enabling hints so an agent can time and verify the action.
4. **F-07, F-08** — calibrate cost, guard solvency, reset per year, and add a damage-avoided reconciliation to NAV.
5. **F-09** — add a lay-up driver/counterfactual, tests, and a profitability floor; verify a stored fleet beats a neglected one on seed 1 once runtime probes work.

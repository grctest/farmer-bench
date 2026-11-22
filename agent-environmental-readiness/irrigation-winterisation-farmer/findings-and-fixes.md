# Findings and fixes — irrigation-winterisation farmer

Severity-ranked findings from a source-verified audit of the winterisation operational loop. Every section-4 symbol was opened in source and its callers traced across `engine`, `tools`, `runner`, `state`, `catalog` and `tests`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO` / `Input/output error` failures on many `src/**` files, on `lat.md/**`, and on every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Unlike an advisory-only seam, the core mechanic **works** — the defects are perception, naming, duplicate/dead code, and profitability. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Winterisation status, day-280 deadline and burst have no observation/read surface at all. | 1, 2 |
| F-02 | Medium-High | `servicePivot` is pivot maintenance, not the close-out; servicing the pivot alone will not prevent a burst. | 3 |
| F-03 | Medium-High | Supplying machine/operator can leave the close-out `QUEUED` and the field un-winterised with no explicit status. | 3 |
| F-04 | Medium | Tool text says "seeded" burst; the live trigger is a deterministic weather/event AND. | 4 |
| F-05 | Medium | No broken state and no repair action — "recovery" is only automatic billing. | 6 |
| F-06 | Medium | Dead `resolveNightEmergency` duplicate advertises a conflicting 45,000¢ burst bill. | 5, 6 |
| F-07 | Low | Byte-identical dead duplicate `src/farmbench/engine/agronomy.ts.new`. | 5 |
| F-08 | Low | Settlement recomputes cost from the constant instead of `burstPipeOutcome.repairCostCents`. | 5 |
| F-09 | **Critical** | No fixed seed is profitable; no winterisation scenario/counterfactual; $650 saving is cosmetic. | 7 |

---

## F-01 — High — no observation or read surface for winterisation

- **Evidence:** a source-wide search of `src/farmbench/engine/observe.ts` finds no `winteris*` or `burst` term. `buildObservation` imports only `waterOpsAlerts` (`observe.ts:154,963`), which covers frost arms and frozen troughs (`water-operations.ts:408-444`). `deadlines` is built from obligations, scheduled items, `namedDeadlines` and the RMA Dec-10 cutoff (`observe.ts:975-1000`); `namedDeadlines` (`:1687-1760`) has no winterisation term. `get_water_status` reports rights/wells/energy only (`tools/registry/water.ts:45-89`) and `manage_water_ops action=status` reports frostArms/troughChecks/heatedTroughs/pivots/outlets/alert IDs only (`tools/registry/water-operations.ts:136-163`). The pure `winterisationStatus` (`water-rights.ts:547-563`) is called only from work-order creation (`tools/registry-work-orders.ts:1327`) and the Night tick (`agronomy.ts:659`). [[lat.md/tools#Observations]]
- **Effect:** the agent cannot answer "is this system closed out, and when is the deadline?" without invoking a mutation tool. The only date disclosure is the `winterise_irrigation` description string (`tools/registry/field-work.ts:311-312`). [[lat.md/land-water#Irrigation hazards and frost]]
- **Fix:** add `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay` to `FieldObservation` (`observe.ts:172-187`) from `winterisationStatus` + `hasIrrigationSystem`; push a named deadline with `enablingTool:'winterise_irrigation'` from `namedDeadlines` (`observe.ts:1687-1710`); add a `winterisationAlerts()` source to the alert assembly (`observe.ts:930-963`) that warns from day 270 and reports overdue/burst fields; echo the fields in both water read tools. Add an observation-level test asserting a day-279 irrigated field shows the deadline and an enabling tool.

## F-02 — Medium-High — `servicePivot` is not the close-out action

- **Evidence:** `servicePivot` (`water-operations.ts:282-316`) posts 6,000¢ and raises `pivotUniformityPct` by 8 (`:21,27,294-310`); it never writes `winterisedYearIndex`/`winterisedDay` (`state/field-state.ts:153-154`). The real close-out is the `winterise_irrigation` work order (`tools/registry/field-work.ts:304-315` → `tools/registry-work-orders.ts:1292-1389` → `applyWinteriseCompletion` at `water-rights.ts:614-636`). `hasIrrigationSystem` uses `pivotUniformityPct` only as an existence signal (`water-rights.ts:592-606`), so servicing a pivot actually increases the field's visibility to the burst check.
- **Effect:** the section-4 framing of `servicePivot` as the close-out is wrong. An agent that services the pivot before the freeze and stops will still pay $650/field on the first sub-zero Night. [[lat.md/land-water#Water operations]]
- **Fix:** in tool descriptions, prompts and [[lat.md/land-water#Water operations]], state that pivot service is uniformity maintenance and *not* winterisation; keep `winterise_irrigation` as the canonical close-out. Optionally add a `winterisationStanding` field to `manage_water_ops action=pivot` result data to redirect the agent. Add a seeded test that a pivot-serviced but un-winterised field still bursts.

## F-03 — Medium-High — machine/operator path can leave close-out pending

- **Evidence:** `createWinteriseIrrigationWorkOrder` (`tools/registry-work-orders.ts:1349-1364`) calls `maybeActivateCropWorkOrder(..., { requireRunnable: false })` when both ids are present. That helper returns `QUEUED` and re-queues the order for `phase_capacity` on activation failure (`:1502-1531`); the winterise tool merges only `dueDay`/warning into the result (`:1356-1364`), with no `winterised` boolean. The no-machine path instead auto-completes and stamps immediately (`:1365-1388`). Settlement of a eventually-completed order does stamp (`crop-completion.ts:1251-1252`), but timing is not guaranteed before day 281.
- **Effect:** the "more realistic" machine path is strictly riskier than the no-machine path and gives the agent no explicit "not yet closed out" signal.
- **Fix:** return `winterisationPending: true`, `workOrderId`, `workOrderStatus` and `enablingTool:'activate_work_order'` on the `QUEUED` branch, plus an overdue warning near day 280; make both branches return a uniform `winterised` boolean. Consider a documented no-machine default for simple farms. Add a seeded test where capacity is unavailable and assert the result states pending status and the field remains un-stamped.

## F-04 — Medium — "seeded" burst is actually deterministic

- **Evidence:** tool description says "seeded burst-pipe/pump failure" (`tools/registry/field-work.ts:311-312`). `burstPipeOutcome` is a pure AND of `!winterised && overdue && coldSnap` (`water-rights.ts:576-585`); `coldSnap = frost || localWeather.tMinC < 0` (`agronomy.ts:669-673`), with no dedicated burst RNG stream ([[lat.md/simulation#Determinism]]). Seasonal tMin after day 280 is −6 to −8 (`weather.ts:72-89`), so the freeze is effectively certain.
- **Effect:** the agent's risk model is misled; there is no probabilistic decision to manage, and the "seeded" claim cannot be verified against state.
- **Fix:** reword the description to the exact deterministic rule; surface `forecastMinC`/`freezeRiskTonight` in observation from the same `fieldWeather` call; either add a real `water.burst` seeded draw (if randomness is intended) or remove all "seeded" language for this event. Add a seeded integration test for the exactly-once notice and charge.

## F-05 — Medium — no broken state, no repair action

- **Evidence:** the burst branch writes only a notice and `burstRepairs` (`agronomy.ts:674-689`); the resulting state spread (`:1230-1250`) has no broken/disabled field flag, and `field-state.ts:153-155` has no burst field. `checkIrrigationFeasibility` / `applyIrrigateCompletion` (`water-rights.ts:298-378,778-995`) never consult a burst record. No `repair_burst_pipe` tool exists; the unused `resolveNightEmergency` models the missing gameplay (F-06).
- **Effect:** recovery is not a stage the agent can play — there is nothing to repair, verify or restore, and the consequence of neglect is a flat fee. [[lat.md/state-seams#Field and records]]
- **Fix:** pick a contract. If economic-only, document it as a fee and rename the notice; if physical, add `burstUntilDay`/pump condition to `FieldState`, gate irrigation while active, and add a priced `repair_burst_pipe` action that clears it and posts the 65,000¢ through the ledger (reusing `resolveNightEmergency` for the on-call path). Add a state-level test for either contract.

## F-06 — Medium — dead duplicate cost helper with a conflicting price

- **Evidence:** `NIGHT_EMERGENCY_KINDS` includes `burst_pipe` (`labour-management.ts:159-163`, 4 hours at `:168-174`); `resolveNightEmergency` (`:246-298`) defaults `repairBillCents` to **45,000¢** (`:270-275`) and returns it as `lossCents`/`repairBillCents` (`:288-297`). No production caller exists anywhere in `src/`; the live charge is 65,000¢ (`water-rights.ts:537`, `agronomy.ts:1209`). [[lat.md/machinery-labor#Hiring, morale, and comp]]
- **Effect:** two published prices for one event, one of them dead; future wiring could silently charge the wrong amount.
- **Fix:** delete the `burst_pipe` kind and its 45,000¢ default, or wire the helper with an engine-derived 65,000¢ value so a single price authority remains. Add a check in `scripts/check-unused-exports.ts` baseline review if it is retired.

## F-07 — Low — byte-identical duplicate source file

- **Evidence:** `src/farmbench/engine/agronomy.ts.new` is byte-identical to `agronomy.ts` (45,249 bytes, 1,266 lines, identical SHA-256 and zero differing lines); it is not an import target (source imports use `./agronomy.ts`).
- **Effect:** dead source and a drift hazard: an edit to one copy may leave the other stale without failing any test or `lat check`.
- **Fix:** delete `agronomy.ts.new`; add a guard against `*.new` / backup files in `scripts/check-architecture.ts` or `scripts/check-orphan-modules.ts`.

## F-08 — Low — settlement ignores the outcome's repair cost

- **Evidence:** `BurstPipeOutcome.repairCostCents` (`water-rights.ts:565-585`) is computed but `agronomy.ts:1209` sums `BURST_PIPE_REPAIR_COST_CENTS` directly. The two agree today; they are not linked.
- **Effect:** a future severity-scaled or catalog-driven outcome would not reach the ledger.
- **Fix:** change `burstRepairs` to carry each outcome's `repairCostCents` and sum those at `:1209`, making `burstPipeOutcome` the single pricing authority; add a unit test where a stubbed outcome cost differs from the constant and assert the ledger uses the outcome.

## F-09 — Critical — no profitable seed, no winterisation counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 (seed 1 = **−$56,345.94**), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three, opening NAV 26,586,000 and one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say fixed costs/yields need calibration and `scripts/check-reference-year.ts` enforces no profitability floor. The scripted driver never irrigates or winterises (source search of `runner/scripted.ts`), so the baseline does not even include the $650 charge. No winterisation driver/scenario exists in [[lat.md/runner-scripts#Lifecycle drivers]] / [[lat.md/runner-scripts#Stress packs and scenario families]], and no counterfactual asserts winterised NAV > neglected NAV ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- **Effect:** correct winterisation can save only `irrigated_fields × $650` — at most a rounding error against a ~$50k loss. The persona's strategy has no measurable payoff in the published benchmark.
- **Fix:** add a `winterisation_response` scenario with close-out/missed arms on seed 1 and publish the NAV delta; extend `scripts/check-reference-year.ts` with its band and, after calibration, a profitability floor; make the scripted driver irrigate and optionally winterise so the charge is regression-locked; add a close-out obligation hint to `buy_water_right` result data (`tools/registry/water.ts:92-130`); then verify through `createRun` → `createSession` → `invokeTool` that the winterised arm's cash exceeds the neglected arm's by exactly `fields × 65,000` cents. Runtime is currently blocked by environment EIO (see folder README). Profitability floor and fixed-cost/yield calibration remain external-data decisions per [[lat.md/agent-readiness]].

## Verified working (no fix required)

- `WINTERISATION_DEADLINE_DAY` (`water-rights.ts:534`) and `winterisationStatus` (`:547-563`) implement the real deadline and year-scoped status; run day 280 = 5 December under the March-first calendar (`core/calendar.ts:9-11,56-67`).
- `hasIrrigationSystem` gating (`water-rights.ts:592-606`) correctly excludes dryland fields and includes tracked pivots and fields with a right/well; effect/operation coupling is invariant-checked (`state/invariants.ts:476-477,488-489`; `scheduler/work-orders.ts:33,189`).
- `winterise_irrigation` is exposed, schema-reachable, and mutates real field state, including the no-machine auto-complete (`tools/registry/field-work.ts:304-315`; `tools/registry-work-orders.ts:1292-1389`; `water-rights.ts:614-636`; `crop-completion.ts:1251-1252`). Fallback schemas cover `field_id`, `machine_id`, `operator_id`, `action`, `mode`, `verb` (`input-schema-fallbacks.json`; `input-schema-fallbacks.ts:115-119,240-244,253`; [[lat.md/tool-domains#Schema fallbacks]]).
- Night cold-snap wiring is live and deterministic (`agronomy.ts:71-76,645-690`), with a once-per-field-year notice id (`:674-689`) and seasonal temperature calibration (`weather.ts:72-89,98-120,333-390`).
- The repair is a real balanced ledger posting plus cash debit of 65,000¢ per burst field (`agronomy.ts:1207-1240`; [[lat.md/finance#Ledger]]).
- `servicePivot` genuinely charges 6,000¢ and raises uniformity (`water-operations.ts:21,27,282-316`; `tools/registry/water-operations.ts:84-98`); frost protection and its crop-survival effect are also real (`water-operations.ts:119-213`; `agronomy.ts:1035-1053`).
- Four-phase/1460-tick clock, dual-basis scoring, and standard/ruleset separation remain intact (`clock.ts#PHASE_WINDOWS`, `core/calendar.ts:4-8`, `scoring.ts#scoreFarmRun`; [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01** — make deadline/status/burst observable; without it an agent cannot even perceive its edge.
2. **F-02, F-03** — clarify and harden the close-out action so a real close-out actually lands before day 281.
3. **F-04** — make the trigger contract match the code (deterministic), and surface freeze risk.
4. **F-06, F-08, F-07** — consolidate to one price authority, settle from the outcome, and delete the dead duplicate helper and `.new` file.
5. **F-05** — decide and document whether a burst is a fee or a break; if a break, add the repair loop.
6. **F-09** — add the winterisation scenario/counterfactual, regression-lock the $650 posting, then pursue profitability floor and fixed-cost/yield calibration once external data are available.

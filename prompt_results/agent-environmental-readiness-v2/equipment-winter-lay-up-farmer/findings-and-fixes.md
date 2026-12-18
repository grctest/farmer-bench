# Findings and fixes — equipment winter lay-up (re-audit)

Re-audit of prompt 46 after remediation. This is a **static audit**: the design docs
(`lat.md`), `README.md` and `src/` were read and searched with grep. **No runtime probe was
run** — no tests, no check chain and no 365-day simulation, per the operator compute limit.

**Verdict: NOT READY.** The storage mechanic itself settles (a real 8,500-cent posting, real
shed cover, real cold-soak protection), but the agent does not control it: the Night pass is
hard-coded to store the whole fleet from the first Night of the run, `layUpRequested` is never
set by any code path, and the advertised reversal tool is the paid one while a free duplicate
exists.

## Evidence labels

- **source-verified** = read in this checkout (`src/`, `lat.md`, tests as text).
- **committed-artifact** = committed document or artifact (e.g. `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** = executed here. **None.**
- **historical** = CHANGELOG or lat.md past-change statement.

## Resolved since previous audit

No previous finding is fully resolved. Two were partially addressed by code that exists now:

- **F2 partially** — a named published lens now exists (`equipment-winter-lay-up-farmer`,
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1035-1041`) and the committed baseline
  records it passing (+349,952 cents on seed 3,
  `docs/reference/scripted-year-baseline.json` `lensCounterfactuals[40]`). It is a machine
  **condition proxy**, not a lay-up measurement (see H3).
- **F4 partially** — `machineColdExposureComparator` now publishes an avoided-loss figure as an
  advisory notice (`src/farmbench/engine/machinery.ts:1660-1698`). It is per machine-night,
  cap-unaware and not attached to the lay-up result.

F5 is still open in behaviour: the six-night cap is now a named, exported constant
(`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, `src/farmbench/engine/machinery.ts:1609`) instead
of an inline number, but the cap is still enforced.

Confirmed still live: `lay_up_machine` registration, the balanced 8,500-cent `repairs`/`cash`
posting on both paths, and shed-based cover protection.

## Previous findings disposition

| # | Previous finding | Status | Current evidence |
|---|---|---|---|
| F1 | Night lay-up ignores `layUpRequested` (hard-coded automatic) | **Still present** | `src/farmbench/engine/machinery-system.ts:2442-2445` still begins `function applyMachineLayUp(...) { const automatic = true; ... }`; no writer ever sets `layUpRequested: true` (only `false` in `machinery-logistics.ts:1666`, `machinery-system.ts:2520`). |
| F2 | No paired lay-up profitability lens | **Partially resolved** | The `equipment-winter-lay-up-farmer` lens exists and is published, but it patches machine condition 95/25 and resale 500k/150k (`lifecycle-drivers-environmental.ts:545-559, 772-773`), never invokes `lay_up_machine`, and never charges the 8,500-cent fee. |
| F3 | Lay-up protection lapses but `laidUp` persists | **Still present** | `layUpProtectionActive` is year/through-year scoped (`machinery-system.ts:2389-2399`); `laidUp` is only cleared by `unlay_machine`/`draw_machine_from_layup` (`machinery-logistics.ts:1751-1966`) and never at spring. No `LAY_UP_EXPIRED` notice exists. |
| F4 | Flat fee, no fogging, no avoided-loss readout | **Partially resolved** | `MACHINE_LAY_UP_COST_CENTS` is still a flat 8,500 (`machinery-system.ts:2356`); no fog step exists (grep for `fog` finds only the tool description, `machinery-logistics.ts:1525`); the advisory comparator exists but the lay-up result carries no `avoidedColdLossCents`. |
| F5 | Six-night cold-loss cap | **Still present** | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts:1609`) is enforced at `machinery-system.ts:2643`; after six charged nights a machine takes no more cold loss that year. |
| F6 | No pre-freeze lay-up deadline signal | **Still present** | `daysUntilFreezingSeason` has only two consumers, both inside `lay_up_machine` result data (`machinery-logistics.ts:1637, 1740`); `namedDeadlines` (`observe-alerts.ts:590`) has no lay-up entry and no `WINTER_LAYUP_DUE` alert exists. |

## Open findings

### Critical

#### C1 (was F1) — Hard-coded automatic Night lay-up stores the fleet from day 1, spends without consent or a cash check, and re-charges after every draw-out

- **Where:** `src/farmbench/engine/machinery-system.ts:2442-2565` (`applyMachineLayUp`), called
  unconditionally from `createMachinerySystem` at `machinery-system.ts:675-678`;
  `src/farmbench/engine/machinery.ts:1520-1525` (`isFreezingSeason`);
  `src/farmbench/tools/registry/machinery-logistics.ts:1660-1680` (`lay_up_machine` stamps
  `layUpRequested: false`).
- **Why:** `const automatic = true` makes the `NOT_REQUESTED` branch unreachable and ignores
  `layUpRequested` completely. `layUpRequested` is never set to `true` anywhere in `src/`
  (grep finds only `false` writes and destructuring removals), so even flipping the constant
  would leave the agent with no way to make a request through the public tool surface.
  The pass gates on `isFreezingSeason(clock.day)` **without a temperature**, and the calendar
  branch is `day <= 45 || day >= 330` (`machinery.ts:1524`). Day 1 is March 1 in this
  March-to-February crop year (`core/calendar.ts:15-17`), so **day 1 is inside the freezing
  band**: on the first Night of every run the pass stores every idle machine. The opening state
  has no work orders (`scenario.ts:800`), ten starting machines (`catalog/data/equipment.json`)
  and a 3,000 sq ft shed with 200 sq ft per implement (`infrastructure-assets.ts:149`,
  `scenario.ts:113-129`), i.e. 15 slots, so all ten fit. The pass posts 8,500 cents per machine
  through `applyEffects` with **no cash check** (`machinery-system.ts:2495-2512`), unlike the
  tool path (`machinery-logistics.ts:1611-1620`); `assertStateInvariants` does not forbid
  negative cash (`state/invariants.ts:247-251`), and `finance.negativeCashDays` exists
  (`invariants.ts:1551-1552`). Because a draw-out clears `laidUp` and the year stamps
  (`machinery-logistics.ts:1918-1936`), the next idle Night lays the machine up **and charges
  8,500 again**; so any draw-out/use/idle cycle bleeds cash. `capacityResourcesForState`
  excludes laid-up machines (`scheduler/capacity.ts:372-379`), so the opening fleet is
  unavailable for work until the agent discovers this.
- **Why the docs disagree:** `lat.md/machinery-labor.md:75` states the tool "now sets
  `layUpRequested` and lays machines up in `standard` runs via the shared night pass" — false
  against current code. The T8 test still expects no lay-up in a state without a realism
  `runConfig` (`tests/unit/engine/chunk-t8-upkeep.test.ts:369-386`), but the live pass has no
  ruleset check at all (`machinery-system.ts:2442-2465`), so that expectation and the code
  cannot both hold.
- **Fix:** in `machinery-system.ts#applyMachineLayUp`, replace `const automatic = true` with a
  run-config flag (default `false`) or require `layUpRequested === true`; make
  `lay_up_machine` set `layUpRequested: true` and let the Night pass be the single settlement
  path (or delete the request branch and keep the synchronous tool, but then remove
  `layUpRequested` from `MachineState`); pass the live temperature to `isFreezingSeason`; add
  the same `state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS` guard the tool uses; skip
  machines whose `layUpThroughYearIndex` already covers the current year; and clear `laidUp`
  at the spring boundary.
- **Evidence:** source-verified.

### High

#### H1 (new) — Two reversal tools with contradictory settlement: `unlay_machine` charges 8,500 cents while `draw_machine_from_layup` is free, and every hint points at the paid one

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:1751-1875`
  (`unLayUpToolEntry`, posts another 8,500-cent `repairs`/`cash` entry) versus
  `machinery-logistics.ts:1884-1966` (`drawMachineFromLayupToolEntry`, no posting); both are
  registered in `tools/registry/machinery.ts:2039-2041`.
- **Why:** the two tools clear exactly the same fields (`laidUp`, `layUpRequested`,
  `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `sprayerLayUp`) but
  one debits 8,500 cents and the other nothing. Every recovery hint names the paid one:
  `observe-alerts.ts:1684` and `observe-alerts.ts:4427` (`MACHINE_LAID_UP`),
  `scheduler/machine-capability.ts:181` and `:630`, `tools/registry/machinery-configure.ts:99`,
  `tools/registry-work-order-activation.ts:1339`. The free tool is only named by the
  structure-sale gate (`tools/registry/structures.ts:131`). An agent that follows the hints pays
  8,500 cents per machine for a no-op that the free tool performs.
- **Fix:** keep one reversal authority. Either delete `unlay_machine` and point every hint at
  `draw_machine_from_layup`, or make `unlay_machine` do distinct paid work (de-winterise, fuel
  service, inspection) and publish that difference; update the hint constants in
  `observe-alerts.ts`, `machine-capability.ts`, `machinery-configure.ts` and
  `registry-work-order-activation.ts` to the surviving tool.
- **Evidence:** source-verified.

#### H2 (was F3) — `laidUp` never clears at spring, and three divergent predicates decide what "laid up" means

- **Where:** `machinery-system.ts:2389-2399` (`layUpProtectionActive`),
  `machinery-system.ts:2408-2419` (`layUpCoverActive`),
  `machinery.ts:733-738` (`machineLaidUpForYear`),
  `infrastructure-assets.ts:1453-1469` (`machineStormSheltered`), plus plain
  `machine.laidUp === true` reads at `machinery-system.ts:1691` (fire exemption),
  `machinery-system.ts:2435-2439` (shed occupancy), `observe-alerts.ts:1678` and
  `tools/livestock/registry-livestock.ts:1435-1450` (milking parlor refuses on bare `laidUp`
  with an enabling hint of `repair_machine`).
- **Why:** a machine laid up in year 0 carries `layUpThroughYearIndex: 1`, so in year 1 it is
  cold- and storm-protected, occupies a shed slot and is exempt from the Night fire roll, while
  `machineLaidUpForYear(machine, 1)` is false, so the work gate and the scheduler treat it as
  fully available. In year 2 cover lapses but `laidUp` is still true: it keeps fire immunity and
  shed occupancy, the alert still says "laid up for winter", and cold soak resumes. A machine
  with `laidUp: true` but no `layUpYearIndex` is storm-sheltered (`machineStormSheltered`
  treats an undefined year as current) yet cold-exposed (`layUpProtectionActive` does not).
  Concretely, a milking parlor laid up in year 0 is refused by the dairy collect path in year 1
  (`registry-livestock.ts:1435-1450`) even though `machineLaidUpForYear(parlor, 1)` is false and
  the scheduler treats it as available. Nothing publishes a `LAY_UP_EXPIRED` notice, and a
  failed shed silently ends cover (`layUpCoverActive`) while the machine stays "stored"
  everywhere else.
- **Fix:** define one exported predicate (for example `machineStoredForYear(machine, year)`
  returning protection, cover and gate state together) and use it for cold soak, storm
  shelter, fire exemption, shed occupancy, alerts and work gating; count only currently
  protected machines against shed capacity; clear `laidUp` (or re-stamp it) at the spring
  boundary with a once-keyed `LAY_UP_EXPIRED` notice; and emit a `LAY_UP_COVER_LOST` notice
  when the referenced shed falls to `STRUCTURE_FAILED_CONDITION_PCT` or below.
- **Evidence:** source-verified.

#### H3 (was F2) — The only lay-up lens is a condition proxy that cannot test the 8,500-cent fee against avoided cold loss

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1035-1041`
  (`equipment-winter-lay-up-farmer`), `:545-559` (`machineLens`), `:324-334`
  (`machineTransform` patches only the first machine) and `:772-773`
  (`SOUND = {condition: 95, resaleValueCents: 500_000}`, `WORN = {condition: 25, resaleValueCents: 150_000}`).
- **Why:** the lens is named for lay-up and its arms are `['stored', 'exposed']`, but the
  transform only overwrites condition and resale on one machine. It never calls
  `lay_up_machine`, never pays `MACHINE_LAY_UP_COST_CENTS`, never enters
  `applyMachineColdExposure` and never reads `layUpProtectionActive`. The committed baseline
  shows it passing with a +349,952-cent NAV delta
  (`docs/reference/scripted-year-baseline.json` `lensCounterfactuals[40]`) — a result that is
  guaranteed by patching condition 95 vs 25 and says nothing about whether storage pays. The
  spec is also not marked `proxy: true` even though `proxyLens`
  (`lifecycle-drivers-environmental.ts:1542-1544`) exists for exactly this case.
- **Fix:** replace the transform with one that invokes the real lay-up path (tool or Night
  pass) and charges the fee in the careful arm, while the control arm leaves the same
  machines exposed; keep a multi-day freezing horizon and publish NAV, condition, resale,
  fee and avoided-loss deltas. Until then, wrap the existing spec in `proxyLens` and rename it
  to a condition lens.
- **Evidence:** source-verified + committed-artifact (baseline row).

### Medium

#### M1 (was F4) — Flat, uncalibrated 8,500-cent fee; no fogging; no avoided-loss readout on the lay-up result

- **Where:** `machinery-system.ts:2356` (`MACHINE_LAY_UP_COST_CENTS = 8_500`),
  `machinery-logistics.ts:1635-1650` and `:1699-1701`, `machinery-system.ts:2495-2549`.
- **Why:** the fee is the same for a 18,000-cent hand tool and a 7,000,000-cent tractor; there
  is no provenance or calibration note, and 8,500 is reused verbatim by unrelated constants
  (`shop.ts:569` replacement cover per day, `crop-completion-harvest.ts:513` stone repair,
  `scripted-day-loop.ts:18` off-farm income), which suggests a magic number rather than a
  priced storage cost. "Fog" appears only in the tool description; no state field or
  settlement models it. The advisory comparator is not part of the tool result, so the agent
  cannot see the avoided loss at the moment it decides to pay.
- **Fix:** scale the fee by `fullConditionValueCents` within a published band (or publish a
  cost table), add a modelled fog/winterisation step with its own cost, and return
  `avoidedColdLossCents` (cap-aware) from `lay_up_machine` and the Night notice.
- **Evidence:** source-verified.

#### M2 (was F5) — Six-night annual cold-loss cap: neglect is free after about a week

- **Where:** `src/farmbench/engine/machinery.ts:1609`
  (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`), enforced at
  `machinery-system.ts:2639-2648`.
- **Why:** per-night loss decays as `1/(1 + 0.25 * exposureCount)` and stops entirely at six
  charged nights, while the freezing season can span ~80 calendar days plus temperature-driven
  nights outside it. After six nights an unstored machine takes no further condition loss for
  the rest of the crop year, so the marginal incentive to lay up disappears. There is no
  calibration comment for the value six.
- **Fix:** replace the hard cap with a cumulative exposure budget (for example loss proportional
  to accumulated freezing-degree-nights with a diminishing but non-zero tail), or justify and
  calibrate the cap against repair/resale data. Publish remaining exposure in the status readout.
- **Evidence:** source-verified.

#### M3 (was F6) — No pre-freeze lay-up deadline signal, and the freeze calendar is misaligned with the season

- **Where:** `machinery.ts:1520-1531` (`isFreezingSeason`, `daysUntilFreezingSeason`);
  `observe-alerts.ts:590` (`namedDeadlines`) and `:1168` (`environmentalReadinessAlerts`);
  `machinery-logistics.ts:1637, 1740` (only consumers of the countdown).
- **Why:** the agent gets `daysUntilFreeze` only after it already calls `lay_up_machine`. There
  is no `WINTER_LAYUP_DUE` alert in the 60-day named-deadline horizon
  (`NAMED_DEADLINE_HORIZON_DAYS`). The calendar branch `day <= 45 || day >= 330` maps to
  Jan 24–Apr 14, which excludes November–December entirely and overlaps the spring planting
  window; `seasonForRunDay` (`core/calendar.ts:136-149`) calls Dec–Feb winter, so the two
  authorities disagree. On day 1 `daysUntilFreezingSeason` returns 0 ("freeze now") in March.
- **Fix:** add a `WINTER_LAYUP_DUE` named deadline and observation alert within the 60-day
  horizon, naming `lay_up_machine` and the exposed machine count; align the calendar band with
  the Dec–Feb season (or derive it from the weather normal); and make the countdown negative/zero
  only inside the real freeze window.
- **Evidence:** source-verified.

#### M4 (new) — `daysUntilFreeze` and `fuelLitres` are declared on `lay_up_machine` but silently ignored, and the ignored-argument policy reports them as honoured

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:1526-1538` (schema) and
  `:1539-1743` (handler reads only `machineId`, `structureId`, `dry_run`);
  `src/farmbench/tools/input-schema-fallbacks.json` (`lay_up_machine` key list includes
  `daysUntilFreeze` and `fuelLitres`); `src/farmbench/runner/tool-validation.ts:134-160`.
- **Why:** `unsupportedToolArgs` accepts a declared key when it is in
  `handlerArgSurfaceFor`, and that surface is the generated JSON table, not the handler. Because
  the table lists both keys, a caller can send them and they are neither read nor echoed in
  `ignoredArgs`; `ignoredArgPolicyReport` classifies them as honoured. This is exactly the
  silent-ignore the `lat.md/tool-domains.md` policy forbids, and `fuelLitres` implies a fuel
  top-up/winter-grade step that the handler does not perform.
- **Fix:** either implement the arguments (fuel top-up and a freeze-countdown echo) or remove
  them from the hand-written schema and from the generated `lay_up_machine` entry; if they stay
  as advisory echoes, return them in `ignoredArgs`.
- **Evidence:** source-verified.

#### M5 (new) — Lay-up observability gaps: protection horizon, exposure count, shed slots and eligibility are invisible

- **Where:** `tools/registry/machinery.ts:774-777` (`get_machinery_status` publishes only
  `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`);
  `observe-views.ts:2802-2821` (observation publishes only `laidUp`, `layUpStructureId`);
  `machinery.ts:82` (`coldExposureCount` is persisted but never surfaced).
- **Why:** `layUpThroughYearIndex` is the field that actually decides protection
  (`machinery-system.ts:2396-2398`), and `coldExposureCount` decides when the six-night cap is
  reached, yet neither appears in any tool or observation (grep finds only internal reads and
  writes). Shed occupancy (`coveredShedForNightLayUp` logic) is never published; the agent has
  to infer free slots from a structure capacity it cannot see in use terms. There is no
  `layUpEligible` flag, so an idle-but-protected machine and an idle-and-exposed machine look
  the same.
- **Fix:** add `layUpThroughYearIndex`, `coldExposureCount`, `coldExposureNightsRemaining`,
  `layUpEligible`, `shedFreeSqFt`/`shedFreeSlots` and `coverActive` to `get_machinery_status`
  and the infrastructure observation.
- **Evidence:** source-verified.

#### M6 (new) — Winter storage capacity is fixed and single-shed: extra machines are left exposed with only a generic notice

- **Where:** `infrastructure-assets.ts:149` (`SHED_SQ_FT_PER_IMPLEMENT = 200`),
  `machinery-system.ts:2427-2440` (hard-coded `structure.id === 'machine_shed'`),
  `machinery-logistics.ts:1488-1514` (same hard-coded id),
  `tools/registry/structures.ts:518-523` (`build_structure` refuses a duplicate `machine_shed`).
- **Why:** the starting shed is 3,000 sq ft = 15 implement slots, and no tool can build or expand a second machine shed (the id is fixed and duplicates are refused). Once the fleet exceeds 15, the Night pass emits a generic `NO_COVERED_SHED` and leaves the rest exposed, and the agent cannot remedy it. `structureId` on `lay_up_machine` accepts any string but only `machine_shed` resolves.
- **Fix:** resolve sheds by `capacityUnit: 'sq_ft'` and a serviceable-cover predicate rather than a literal id, allow building additional or larger sheds, and publish remaining capacity.
- **Evidence:** source-verified.

#### M7 (new) — Three freezing authorities disagree (calendar band, 2 °C daily mean, 0 °C daily minimum)

- **Where:** `machinery.ts:1520-1525` (`isFreezingSeason`: mean `< 2` °C or day band);
  `machinery-system.ts:2445` (lay-up pass: calendar only);
  `observe-views.ts:2806-2808` (observation: `todayWeather.tMinC < 0`);
  `machinery-system.ts:2590` (cold soak: temperature).
- **Why:** an agent can read `freezing: false` (min above 0) on a day when cold soak settles
  (mean below 2), or read `freezing: true` on a day when no loss applies; and the automatic
  lay-up runs on warm days inside the calendar band while missing cold November–December days
  outside it. The `get_machinery_status` `freezingBasis` ("calendar" vs "temperature") does not
  reconcile them.
- **Fix:** one exported freeze predicate with one threshold, used by lay-up, cold soak,
  observation, status and work-window gates; source the temperature from the same
  `weatherForRunDay` read and expose the basis.
- **Evidence:** source-verified.

#### M8 (new) — The 365-day cold-start driver is test-only and absent from the committed baseline

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1943-2094`
  (`COLD_START_DRIVER_ID`, `COLD_START_DRIVER_SPEC`, `COLD_START_LENSES`, `evaluateColdStartDrivers`).
- **Why:** `COUNTERFACTUAL_LENS_IDS` does not include `cold_start`
  (`lifecycle-drivers-environmental.ts:1935-1936`; pinned by
  `tests/unit/runner/drivers-scenarios-competitors.test.ts:306`), no script or CLI calls
  `evaluateColdStartDrivers` (grep finds only the definition and the test), and
  `docs/reference/scripted-year-baseline.json` has 120 lens rows with no `cold_start`. It is
  also a condition override (95 vs 35, `outOfService`, forced downtime) rather than a lay-up
  test, and it never charges the fee.
- **Fix:** either publish it in `COUNTERFACTUAL_LENSES` and the baseline (after making the arms
  differ only in storage), or delete it so the test suite does not pin an unreachable seam.
- **Evidence:** source-verified + committed-artifact (baseline).

### Low

#### L1 (new) — The cold-exposure comparator notice disagrees with settlement

- **Where:** `machinery.ts:1660-1698` (`machineColdExposureComparator`),
  `observe-views.ts:5151-5183`, versus `machinery-system.ts:2615-2659`.
- **Why:** the comparator fires for laid-up, out-of-service and cap-reached machines, always
  reports `laidUpLossPct: 0` (even when the machine is already laid up), and ignores
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` and the decay. Its "exposed loss" can therefore
  differ from what the Night pass would charge, while the message reads like a settlement
  preview ("Advisory only" is appended, but the numbers are not the settlement numbers).
- **Fix:** build the comparator from the same exposure helper the Night pass uses (including
  cap and decay), skip laid-up/out-of-service machines, and label it explicitly counterfactual.
- **Evidence:** source-verified.

#### L2 (new) — `sprayerLayUp` is write-only state

- **Where:** written at `machinery-logistics.ts:1671-1679` and `machinery-system.ts:2525-2533`,
  read only by `tools/registry/machinery.ts:777` for display; cleared at
  `machinery-logistics.ts:1834, 1925`.
- **Why:** no gate or settlement path reads `tankDrained` or `chemicalSegregated`; sprayer
  protection runs entirely off `laidUp`. The record implies a winterisation consequence that
  does not exist.
- **Fix:** either gate sprayer work/settlement on `sprayerLayUp` (for example a clean-out
  requirement before the next spray) or remove the seam and the display field.
- **Evidence:** source-verified.

#### L3 (new) — Asset watch labels a stored machine `degraded` and points at `repair_machine`

- **Where:** `observe-views.ts:2549-2567` (`projectAssetWatch`).
- **Why:** `machine.laidUp === true` is mapped to `serviceState: 'degraded'` with
  `enablingTool: 'repair_machine'` (unless paused). A machine in storage is not degraded and
  does not need repair; the agent gets the wrong next action, and the free draw-out tool is not
  offered.
- **Fix:** give stored machines their own state (or `ok`) with `enablingTool:
  'draw_machine_from_layup'`/`get_machinery_status`.
- **Evidence:** source-verified.

#### L4 (new) — lat.md claims the lay-up tool sets `layUpRequested` and uses the Night pass; the code does the opposite

- **Where:** `lat.md/machinery-labor.md:75` versus `machinery-logistics.ts:1660-1680` and
  `machinery-system.ts:2442-2465`.
- **Why:** the doc describes an agent-request seam that does not exist. An agent or developer
  reading the design docs would expect `layUpRequested` to be the trigger; the tool actually
  lays up synchronously and writes `layUpRequested: false`.
- **Fix:** correct the doc to the implemented contract, or implement the doc's contract as part
  of C1.
- **Evidence:** committed-artifact vs source-verified.

#### L5 (new) — Storage-prep cost is booked to `repairs`, not `storage`

- **Where:** `machinery-system.ts:2497-2510`, `machinery-logistics.ts:1642-1657` and
  `:1810-1825` all debit `repairs`.
- **Why:** `repairs` already mixes repair cost with storage and de-winterisation fees
  (`CHART_OF_ACCOUNTS` has a dedicated `storage` expense, `ledger.ts:116`), so the reported
  repair spend overstates repairs and the cost-vs-damage-avoided comparison is muddied.
- **Fix:** post lay-up and storage-prep fees to `storage` (and any de-winterisation service to
  `repairs`), keeping the tool and Night paths on one helper.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `lay_up_machine` is registered (`machinery.ts:2039`), refuses unknown machines,
  failed/full sheds, busy machines and insufficient funds, and stamps `laidUp`,
  `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex` and `layUpDay`
  (`machinery-logistics.ts:1539-1745`).
- **source-verified** both the tool and the Night pass post a balanced 8,500-cent
  `repairs` debit / `cash` credit and recompute `finance.cashCents` from the ledger
  (`machinery-logistics.ts:1642-1658, 1684-1688`; `machinery-system.ts:2495-2512`).
- **source-verified** `layUpCoverActive` gives real protection from cold soak while the shed
  stands, and `machineColdExposureLossPct` scales loss with degrees below freezing and
  cold-start risk (`machinery-system.ts:2408-2419, 2622-2659`; `machinery.ts:1615-1632`).
- **source-verified** `MACHINE_LAY_UP_NOTICE` is emitted beside the state mutation, not instead of
  it (`machinery-system.ts:2541-2550`; `machinery-logistics.ts:1689-1702`).
- **source-verified** `COLD_WEAR_MULTIPLIER` exists and is settled into working-machine wear
  (`machinery.ts:167`; `machinery-system.ts:438-440`), and `sellAutomationAsset` /
  `workWindowGateForOrder` exist (`automation-assets.ts:552`, `work-windows.ts:340`) though they
  are outside this lens.

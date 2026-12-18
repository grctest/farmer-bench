# Findings and fixes - tractors and drawbar implements

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. Every finding is **source-verified** unless labelled
otherwise. No runtime probe was authorized.

## Resolved since prior audit

The prior audit (this folder, historical reports dated before this pass) recorded
F-01-01 through F-01-04. Current-source status:

| Prior finding | Status | Current evidence |
|---|---|---|
| F-01-01 lay-up cover spans the next year while capacity is year-scoped | **Still open** | `machinery-system.ts#layUpProtectionActive` still accepts `layUpThroughYearIndex >= yearIndex` (lines 2389-2399) while `machinery.ts#machineLaidUpForYear` requires `layUpYearIndex === yearIndex` (733-738); both writers stamp `yearIndex + 1` (`machinery-system.ts` line 2523, `machinery-logistics.ts` line 1669). |
| F-01-02 explicit lay-up branch is unreachable | **Still open** | `machinery-system.ts#applyMachineLayUp` still begins `const automatic = true` (line 2443); nothing in production sets `layUpRequested: true` (only `false` writes exist), so the `NOT_REQUESTED` branch is dead. |
| F-01-03 cold exposure charged to out-of-service machines | **Resolved** | `machinery-system.ts#applyMachineColdExposure` now returns the machine unchanged when `machine.outOfService === true` (line 2622-2627) before any condition write. |
| F-01-04 `FUEL_RESERVE_LOW` notice id not day-stamped | **Still open** | `machinery-system.ts#applyFuelReserveNotices` still uses `NOTICE-${FUEL_RESERVE_LOW_ALERT_CODE}-${machineId}` (line 2331) with no day/year, so `addNoticeOnce` suppresses a second dry-down for the rest of the run. |

## Open findings (severity-ranked)

### F-01-05 - High - The machine spill failure class has no trigger

- File/symbol: `src/farmbench/engine/machinery.ts#recordMachineSpill`,
  `#containMachineSpill`, `#cleanMachineSpill`;
  `src/farmbench/engine/machinery-system.ts#settleMachineSpills`.
- Caller chain: `settleMachineSpills` is called from the Night pass and reads
  `machine.spill`, but **no production caller invokes `recordMachineSpill` or
  `containMachineSpill`** (verified by repository-wide search: the only hits are
  their definitions in `machinery.ts`). The general waste-spill tools
  (`record_spill`/`contain_spill` in `operations.ts`) write `waste.spills`, a
  different seam.
- Before/after: `machine.spill` is always `undefined`; no `MACHINE_SPILL`
  notice, no spread share, no cleanup charge can ever occur. The only live fuel
  loss is the `fuel_tank` weep (`applyYardTankLeak`), which is a structure leak,
  not a machine release.
- Ledger/NAV effect: none today, because the intended
  `MACHINE_SPILL_CLEANUP_BASE_CENTS` (3,600c) + 15c/L cleanup and spread
  liability are unreachable.
- Severity: High (a required failure class in the audit contract is absent).
- Fix: give the seam a real source and a real action. E.g. on a breakdown or
  structural break of a hydraulic/fuel component, write
  `recordMachineSpill(machine, 'hydraulic', boundedLitres, clock.ticks)` in the
  same Night pass that sets `outOfService`, and register a public
  `contain_spill`/`clean_spill` machine action that calls
  `containMachineSpill` then settles `machineSpillCleanupQuoteCents`. If the
  seam is intentionally deferred, delete the unreachable notices from status
  so it is not advertised as implemented.
- Regression (negative): force a hydraulic breakdown on `row_crop_tractor_150`
  during an active till order; assert `machine.spill.kind === 'hydraulic'`,
  a `MACHINE_SPILL` notice exists, and the cleanup posting appears exactly once.
- Regression (positive): a machine with no spill is byte-identical; a second
  release while one is open returns the machine unchanged.

### F-01-06 - High - Fueled-machine fuel is expensed and inventory-credited twice

- File/symbol: `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`
  (lines 2127-2204, regime branch), `src/farmbench/engine/machinery.ts#fuelConsumptionPosting`,
  `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`
  (yard posting lines 1079-1098), `machinery-system.ts` tank draw.
- Caller chain: a work order progresses -> `runScheduler` -> `postWorkOrderCosts`
  with `burnLitres > 0` and `machine.fuelTankL !== undefined` -> `regimePosting`
  debits `fuel` and credits `inventory`. Independently, filling that tank
  through `refuel` already debited `fuel_expense` and credited `inventory` for
  the same litres. The machinery Night pass reduces `fuelTankL` with no ledger
  entry.
- Before/after: one litre purchased into a tank and later burned produces two
  expense debits (`fuel_expense`, `fuel`) and two `inventory` credits. Cash is
  unchanged in both postings, so NAV cash is not minted, but P&L overstates
  expense and the inventory account is under-credited.
- Ledger/NAV effect: ledger expense and inventory balances wrong; NAV prices
  lots, not the ledger inventory balance, so direct NAV impact is none - the
  corruption is in the books and in any profit-based decision.
- Severity: High (every fueled-machine work order).
- Fix: recognise fuel once. Since the chart has no machine-tank asset account,
  the smallest correct fix is to stop posting fuel/inventory in
  `postWorkOrderCosts` for machines whose tank was already paid in by
  `refuel` (post wear cash only), leaving the physical tank draw as the
  consumption record. Alternatively add a `machine_fuel` asset account and
  post `inventory -> machine_fuel` at refuel and `machine_fuel -> fuel` at burn.
- Regression (negative): buy 10 L from the yard into `utility_tractor_75`,
  run one till order that burns 10 L; assert exactly one fuel expense debit and
  one inventory credit across the whole chain.
- Regression (positive): a tankless implement setup still posts its single
  cash fuel charge for burn.

### F-01-07 - Medium - Contaminated diesel can be burned; machine quality stamp has no writer

- File/symbol: `src/farmbench/engine/machinery.ts#stampMachineFuelQuality`
  (no caller), `#fuelQualityUpliftPct`;
  `src/farmbench/tools/registry/machinery-logistics.ts#consumeDiesel`;
  `src/farmbench/engine/fuel-pricing.ts#fuelLotOutletGate`; wired outlets in
  `tools/registry/market-channels.ts` (sale), `tools/registry/insurance.ts`,
  `engine/lender.ts` (collateral).
- Caller chain: sale/collateral/insurance call the shared gate, but `refuel`'s
  yard draw reads only `persistedFuelGrade` (summer/winter), never
  `fuelContaminationPct`, and never stamps the machine. `fuelQualityUpliftPct`
  in the wear/burn pass therefore always reads 0 in live play.
- Before/after: a contaminated diesel lot is refused at three outlets but can
  be burned through `refuel`; the machine carries no contamination stamp, so
  burn, wear and quotes are unchanged.
- Ledger/NAV effect: the contaminated lot's book value is consumed as if clean
  (inventory credit at book), with no quality uplift.
- Severity: Medium.
- Fix: (1) in `consumeDiesel`, call
  `fuelLotOutletGate(lot, 'burn', { requireWinter: freezing })` and refuse on
  `FUEL_CONTAMINATED` before drawing; (2) call
  `stampMachineFuelQuality(machine, drawnGrade, contaminationPct)` on a
  successful draw so `fuelQualityUpliftPct` has a live input.
- Regression (negative): stamp a yard lot `fuelQualityStamp: 'contaminated'`,
  call `refuel {machineId, litres}`; assert refusal with `FUEL_CONTAMINATED`,
  no inventory change, no tank change.
- Regression (positive): clean winter lot on a freezing day fills the tractor;
  assert `winterDiesel === true`, `fuelContaminationPct === 0`, no uplift.

### F-01-08 - Medium - Scheduler auto-dispatch does not claim a shared attachment

- File/symbol: `src/farmbench/engine/scheduler/index.ts#runScheduler` (claimed
  machine/operator sets, lines 782-830 and 1216-1274);
  `scheduler/work-orders.ts#boundAttachmentIds`.
- Caller chain: `boundAttachmentIds` is consulted by the activation tool
  (`registry-work-order-activation.ts` lines 1020-1035) but never by
  auto-dispatch. `claimedMachineIds` starts from `boundMachineIds` and grows
  only from `order.machineId`.
- Before/after: two queued till orders that both name
  `chisel_plow_12ft` as `configuredAttachmentId`, bound to two different
  tractors, can both become active in one pass; both `workingMachineId`
  resolutions return the same implement, so one physical implement works two
  fields and takes double wear.
- Ledger/NAV effect: one implement's condition pays for two orders; its
  `outOfService` gate does not stop the second order.
- Severity: Medium.
- Fix: seed `claimedAttachmentIds` from `boundAttachmentIds(nonActiveOrders)`,
  claim `order.configuredAttachmentId` (and the resolved machine stamp) for
  each dispatched order, and leave the order queued when the attachment is
  already claimed.
- Regression (negative): two tractors, two operators, two queued till orders
  with the same configured attachment; one pass must dispatch exactly one.
- Regression (positive): after the first order completes, the second
  dispatches on the next pass.

### F-01-09 - Medium - Implement fouling is helper-only; `clean_implement` recovers nothing consumed

- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`,
  `#implementNeedsCleaning`, `#foulingFuelUpliftPct`, `#foulingWearUpliftPct`,
  `#cleanImplementToolEntry`; `IMPLEMENT_FOULING_REFUSAL_PCT`.
- Caller chain: none. Repository search finds the helpers only in their own
  file; `implementNeedsCleaning` is called by nothing, the fuel/wear uplift
  helpers are called by nothing in `machinery-system.ts`, and no binding gate
  reads `IMPLEMENT_FOULING_REFUSAL_PCT`. `clean_implement` posts 2,500c and one
  worker hour, writes `lastCleanoutDay`/`foulingPct: 0`, and no settlement reads
  either field.
- Before/after: an implement 30+ days from cleanout is exactly as efficient as
  a freshly cleaned one; paying for cleaning changes no fuel, wear, seedbed or
  refusal.
- Ledger/NAV effect: 2,500c expense with no modelled benefit.
- Severity: Medium (advertised recovery that recovers nothing; the lat design
  doc itself states fouling is advisory).
- Fix: consume the helpers in the machinery regime: add
  `foulingFuelUpliftPct(implementFoulingPct(...))` to the order fuel uplift and
  `foulingWearUpliftPct(...)` to the implement's wear factor, refuse binding at
  or above `IMPLEMENT_FOULING_REFUSAL_PCT` until a paid cleanout, and publish
  `foulingPct`/`lastCleanoutDay` in `get_machinery_status`.
- Regression (negative): leave `field_cultivator_15ft` uncleaned for 40
  simulated days and run a till order; assert fuel uplift up to +8%, wear up
  to +10%, and a refusal once fouling reaches 1.0.
- Regression (positive): `clean_implement` resets to 0, posts 2,500c exactly
  once, and the next till order has no uplift.

### F-01-10 - Medium - Service-overdue pause has no enabling tool and no automatic resume

- File/symbol: `src/farmbench/engine/scheduler/index.ts` verdict pause (lines
  1044-1069); `src/farmbench/engine/observe-views.ts#buildObservationTail`
  (lines 4924-4980); `scheduler/carry-over.ts#autoResumeDecision` (lines
  708-717).
- Caller chain: dispatch re-validates `machineCapabilityVerdict`; `DUE_SERVICE`
  pauses the order as `paused_operator` with reason `DUE_SERVICE:...`. The
  observation tail maps only `machine breakdown`, `machine refuel`,
  `operator_exhausted` and `operator no longer qualified`; the Night resume plan
  never passes `allowOperatorResume`, so the order stays paused until the agent
  manually services and calls `resume_work_order`.
- Before/after: a service-overdue tractor stops an order with a raw reason and
  no recovery tool in the alert; `SERVICE_DUE` notices exist, but the paused
  order's `enablingTool` is absent.
- Ledger/NAV effect: idle bound machine and operator hours; service cost when
  finally performed.
- Severity: Medium.
- Fix: map the `DUE_SERVICE` pause prefix to `schedule_maintenance` (then
  `resume_work_order`) in the observation tail, and allow Night auto-resume
  once the service clock is cleared, or add the `allowOperatorResume` flag for
  engine-gate pauses.
- Regression (negative): cross the 100 h clock mid-order; assert the order is
  paused with an alert naming `schedule_maintenance`.
- Regression (positive): after the Night service, `resume_work_order` succeeds
  and the order progresses again.

### F-01-12 - Medium - Tillage implements are interchangeable; the subsoiler is not required for a deep rip

- File/symbol: `src/farmbench/tools/registry-work-orders.ts#planDeepTillEffect`
  and `#planOperationCapacity`; `scheduler/machine-capability.ts` (attachment
  gate requires only `till`); catalog rows for the three tillage implements.
- Caller chain: `start_work_order {operation:'till', attachmentId, deepDepthCm, shankSpacingCm}`
  -> `planDeepTillEffect` validates only physics bounds -> `machineCapabilityVerdict`
  requires `till` on the attachment. `chisel_plow_12ft` and
  `field_cultivator_15ft` carry `till`, so either can produce the `deep_till`
  settlement that the subsoiler is supposed to own; the subsoiler is actually
  slower (5 kph vs the published fallback for the others).
- Before/after: the deep-rip consequence (deepCompaction relief, rooting-depth
  extension) is reachable with every till implement and no catalog identity is
  read.
- Ledger/NAV effect: fuel uplift up to +15% is charged for the deep pass on any
  implement; the asset choice does not change the consequence.
- Severity: Medium.
- Fix: require a catalog `deep_till` capability (or `equipmentId === 'subsoiler'`)
  for `deep_till`, or publish per-implement depth/shank bounds from the catalog
  so the three assets differ by more than width.
- Regression (negative): `start_work_order {operation:'till',
  attachmentId:'chisel_plow_12ft', deepDepthCm:40, shankSpacingCm:30}` must be
  refused (`IMPLEMENT_INCOMPATIBLE` or `INVALID_TILL_SETTINGS`).
- Regression (positive): the same call with `subsoiler` is accepted and the
  completion writes deepCompaction relief.

### F-01-01 - Medium - Lay-up cover spans the next crop year while capacity is year-scoped (prior, open)

- File/symbol: `machinery-system.ts#layUpProtectionActive` (lines 2389-2399),
  `#layUpCoverActive`, `machinery.ts#machineLaidUpForYear` (733-738).
- Caller chain: Night `applyMachineLayUp` writes `layUpThroughYearIndex =
  yearIndex + 1`; cold exposure reads `layUpCoverActive`; capacity reads
  `machineLaidUpForYear`.
- Before/after: year N: laid up, 8,500c posted. Year N+1: the machine is
  schedulable (`machineLaidUpForYear` false) but takes no cold loss and no
  second prep charge, and still occupies a shed slot.
- Ledger/NAV effect: one prep charge covers two winters; protected NAV in the
  second winter is not written down.
- Severity: Medium.
- Fix: make the protection window exactly the stamp year in
  `layUpProtectionActive` (or count through-year machines as laid up in
  `machineLaidUpForYear`/capacity). One predicate shared by both reads.
- Regression (negative): lay up in year N, advance to a freezing night in year
  N+1; assert either 8,500c posts again or the machine is counted laid up, and
  cover is not free.
- Regression (positive): stay inside year N; assert no second charge and no
  cold loss; `draw_machine_from_layup` returns the slot.

### F-01-02 - Medium - Explicit lay-up intent is unreachable in the Night pass (prior, open)

- File/symbol: `machinery-system.ts#applyMachineLayUp` (`const automatic = true`,
  line 2443).
- Caller chain: Night -> `applyMachineLayUp`. The literal `true` makes the
  `layUpRequested` branch and its `NOT_REQUESTED` notice unreachable;
  `layUpRequested` is only ever written `false` (tool and system).
- Before/after: a machine with `layUpRequested = true` is treated as every idle
  machine; the notice branch is dead.
- Ledger/NAV effect: none directly; intent and feedback are indistinguishable.
- Severity: Medium.
- Fix: derive `automatic` from state (e.g. `!machines.some(m => m.layUpRequested)`)
  or delete the unreachable branch and notice.
- Regression (negative): `layUpRequested = false` still auto-lays-up in the freezing season.
- Regression (positive): `layUpRequested = true` with no shed returns the
  explicit `NO_COVERED_SHED`/`NOT_REQUESTED` feedback, not silence.

### F-01-04 - Low - `FUEL_RESERVE_LOW` notice id is not day-stamped (prior, open)

- File/symbol: `machinery-system.ts#applyFuelReserveNotices` (line 2331).
- Caller chain: tank draw -> `lowReserve` set -> notice via `addNoticeOnce`.
- Before/after: one notice per machine per run; a second dry-down after refuel
  is suppressed.
- Ledger/NAV effect: none; observability only.
- Severity: Low.
- Fix: append `clock.yearIndex`/`clock.day` to the id.
- Regression (negative): refuel, draw down again, expect a second notice.
- Regression (positive): same-day retry still dedupes.

### F-01-11 - Low - Deep-compaction disclosure (90%/year) disagrees with settlement (100% persisted)

- File/symbol: `soil-grading.ts#deepCompactionCarryover` /
  `DEEP_COMPACTION_ANNUAL_PERSISTENCE` used only by
  `observe-alerts.ts#deepCompactionCarryoverAlerts`;
  `crop-completion-harvest.ts` lines 918-926 read raw `field.deepCompaction`.
- Caller chain: the advisory alert computes `deep * 0.9^years`; harvest reads
  the un-decayed persisted field.
- Before/after: a field with `deepCompaction = 0.5` is shown as 0.45 after one
  year but still settles at 0.5.
- Ledger/NAV effect: harvest yield factor is lower than the disclosure implies
  (`soilGradingQualityFactor` deep term 0.08).
- Severity: Low.
- Fix: either apply the carryover at the year boundary as a persisted write, or
  disclose the raw persisted value in the alert (no decay claim).
- Regression (negative): one-year rollover; assert the alert figure and the
  harvest factor use the same number.
- Regression (positive): same-year (0 elapsed) carry equals the raw value.

### F-01-13 - Low - `unlay_machine` is dominated by the free `draw_machine_from_layup`

- File/symbol: `machinery-logistics.ts#unLayUpToolEntry` (posts 8,500c) versus
  `#drawMachineFromLayupToolEntry` (cost 0, clears the same stamps).
- Caller chain: both clear `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `layUpStructureId`, `layUpDay`, `sprayerLayUp`; the draw path posts nothing.
- Before/after: a rational agent always draws for free; the priced reversal
  never runs.
- Ledger/NAV effect: the 8,500c unlay revenue path is dead.
- Severity: Low.
- Fix: keep one authority - either charge the storage-prep cost on the draw
  path or make `unlay_machine` free and delete the duplicate.
- Regression (negative): both paths must post the same cost (or both zero) for
  the same stamp clear.
- Regression (positive): draw when not laid up returns `ALREADY_DRAWN_OUT`
  without charge.

### F-01-14 - Low - Automatic lay-up is calendar-only and can re-charge a machine still marked laid up

- File/symbol: `machinery-system.ts#applyMachineLayUp` (lines 2442-2565).
- Caller chain: Night pass -> `applyMachineLayUp`; the freezing test is
  `isFreezingSeason(clock.day)` without a temperature, and the loop skips only
  `layUpProtectionActive`, not `machine.laidUp === true`.
- Before/after: on warm days inside the calendar band, idle machines are still
  laid up at 8,500c each; in year N+2 a machine still stamped `laidUp` is
  charged again because the through-year window lapsed.
- Ledger/NAV effect: 8,500c per machine per re-charge.
- Severity: Low.
- Fix: pass the weather temperature to `isFreezingSeason`, and skip when
  `machine.laidUp === true` (with a one-year protection predicate per
  F-01-01).
- Regression (negative): warm day 10 in the calendar band, machine already
  laid up from two years ago; assert no second 8,500c charge.
- Regression (positive): first freezing night with an unlaid machine posts
  exactly one 8,500c charge.

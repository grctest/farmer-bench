# Stage 5 - Nightly losses

Predation plus disease mortality settlement by calendar day.

## What works (source-verified)

- Every Night the livestock tick settles fox-raid head loss, disease mortality,
  parasites, heat and other causes through `settleMortality`, and the herd
  book value is written down for gross head loss (with births added back before
  pricing the loss) in `settleHerdBookValue`
  (`src/farmbench/engine/livestock-tick.ts` at ~978-987, ~1555-1581;
  `src/farmbench/engine/livestock.ts` at ~352-391, ~577-590). The write-down
  posts a balanced `losses`/`livestock` ledger entry
  (`src/farmbench/engine/livestock.ts` at ~671-681).
- The opt-in predation Night pass now removes **head and value together** for a
  kill through `removeHeadAndValue`, appends a `death` movement (so the disposal
  clock sees it), and posts the matching `livestockWriteOffEntries`
  (`src/farmbench/engine/predation.ts` at ~956-984;
  `src/farmbench/engine/livestock-value.ts` at ~140-271, ~448-463). This was
  the main remediation claim and it is real: the write-off is balanced and the
  herd's `valueCents` is reduced by the same amount.
- Individual and poultry-batch counts are re-apportioned by
  `withUpdatedBatchCounts`, and the removed individual is retired `dead`
  (`src/farmbench/engine/livestock-value.ts` at ~89-133, ~243-250).
- Injured animals take a 5-point health hit
  (`src/farmbench/engine/predation.ts` at ~985-990).
- Dead-stock pressure has a real consequence: `advanceDisposalCompounding`
  charges undisposed dead stock past its deadline, adds enteric outbreak
  pressure and records a neighbour complaint
  (`src/farmbench/engine/livestock-husbandry.ts` at ~1653-1765). The Night-scoped
  settlement key makes a Night re-run idempotent while the next night can charge
  again (uncommitted change, ~1685-1690).
- Carcass attractance feeds predation risk and disease introduction
  (`src/farmbench/engine/predation.ts` at ~424-431, ~1062-1071).

## What is broken or missing for an AI agent

- **Event cap permanently disables predation (High, `PF-2`).**
  `MAX_PREDATION_EVENTS` is 24 (`src/farmbench/engine/predation.ts` at ~118).
  `advancePredationNight` skips the herd outright once
  `current.events.length >= MAX_PREDATION_EVENTS` (~910-912). Events are only
  ever appended (~954); no tool action clears them
  (`src/farmbench/tools/registry/predation.ts` at ~42-167), and the invariant
  only rejects more than 24 (`src/farmbench/engine/state/invariants-livestock.ts`
  at ~401). A head-independent risk is rolled even for an empty herd, which can
  log `injury`/`stress` events and burn the cap before restock
  (`src/farmbench/engine/predation.ts` at ~938-950). After the cap the herd is
  immune forever, while `predationRiskView` still reports live risk.
- **Realized loss is still not structured, and the notice lags (Medium,
  `PF-3`, prior H1).** `HerdObservation` carries `predationRiskBand`,
  `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak` and
  `historicalEvents` but no loss field
  (`src/farmbench/engine/observe.ts` at ~1402-1446). The tick computes
  `predationLossCents` and `realizedLossCents` into a notice only
  (`src/farmbench/engine/livestock-tick.ts` at ~879-892, ~950-964) and persists
  them as undeclared herd fields (`~149-150`, `~1784-1785`) that no other module
  reads (grep). `recordedKillHead` matches events by `completedClock` day
  (`~880-889`), but `advancePredationNight` stamps events with `state.clock`,
  the post-advance morning (`src/farmbench/engine/predation.ts` at ~890,
  ~941-951), so the notice reports the previous night's kill, never the night it
  accompanies. Fixing the clock (`PF-5`) would make the day match fail
  entirely, so attribution must come from the settlement itself.
- **Disposal compounding clocks off the newest death (Medium, `PF-11`).**
  `staleDisposalClock` takes `Math.max(...outstandingOrdinals)` and measures
  lateness from it (`src/farmbench/engine/livestock-husbandry.ts` at
  ~1561-1577). A fresh death can push the herd back inside the deadline and stop
  the charge on an old carcass. Also `enableDisposalCompounding` is declared
  (`~48`; `src/farmbench/engine/state/invariants-extra.ts` at ~2738-2741) but is
  never written or read, and `disposalCompoundingNight` always calls the
  advance (`src/farmbench/engine/finance/lifecycle-night.ts` at ~41-47),
  contradicting `lat.md/livestock-systems.md` ("gated by the
  enableDisposalCompounding run flag").
- **Kill/injury are not distinguished in the persisted loss (Low, `PF-14`,
  prior L2).** Events carry `kind` and `head`
  (`src/farmbench/engine/state/herd-state.ts` at ~380-387), but the movement
  note is only `predation:<predator>` and the write-off is head-proportional;
  no animal ids are attached even though an individual was retired
  (`src/farmbench/engine/predation.ts` at ~956-975).
- **Injuries have no treatable state (Low, `PF-17`).** The recovery path
  advertises `manage_livestock action=treat` for injuries
  (`src/farmbench/engine/predation.ts` at ~603-614), but an injury only lowers
  health; nothing records a case for treatment to resolve.
- **Movement cap is a dead duplicate (Low, `PF-19`).**
  `MOVEMENT_RECORD_CAP = 256` in `src/farmbench/engine/livestock-cohorts.ts` at
  ~64-71 has no callers; `lat.md/nutrient-herd-detail.md` itself calls it a
  legacy constant, and the live cap is `HERD_MOVEMENT_CAP` in
  `src/farmbench/engine/livestock-movements.ts`.

## Fix

Keep the event cap as retention rather than a switch (append then
`slice(-MAX_PREDATION_EVENTS)`, or prune before the draw), skip empty herds, and
add a bounded clear action. Source the realized-loss projection from
`removeHeadAndValue`/`settleMortality` settlement and publish it in
`HerdObservation`. Measure disposal lateness from the oldest outstanding death
and either read the compounding flag or delete it and the doc claim. Attach
kill/injury kind and animal ids to the movement. Retire the unused movement-cap
constant.

## Verdict

**Losses are real and now settle value and ledger together, but the attribution
surface and several clocks are wrong.**

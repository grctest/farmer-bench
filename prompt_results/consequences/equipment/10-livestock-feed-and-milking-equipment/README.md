# Consequence audit — livestock feed and milking equipment

Source-only audit of neglected, delayed, misconfigured, contaminated, broken or unsafely
operated TMR mixing, milking parlor and bulk milk tank assets, traced from current
catalog and engine source through herd-wide damage, SCC/mastitis climb, cooling failure,
spoilage and dump, processor refusal, paid recovery, valuation and NAV settlement.
Runtime was not re-probed.

## Scope

Three catalog ids, all `construct`-capable specialist T1 machines in
`src/farmbench/catalog/data/equipment.json` (committed-artifact). None is in the
opening `starting_fleet`, so each must be purchased through public acquisition before
its chain can run; purchased units receive generated `machineId`s while
`equipmentId` stays the catalog id:

- `tmr_mixer` — tractor mount, 75 hp required, 5 L/h, 7-day lead,
  3,500,000¢ / 1,800,000¢ / 78,000¢.
- `milking_parlor` — self-propelled, 6 stalls, 28-day lead,
  9,000,000¢ / 4,500,000¢ / 200,000¢.
- `bulk_tank` — self-propelled, 2000 L, 14-day lead,
  2,200,000¢ / 1,100,000¢ / 50,000¢.

The opening herd `H-001` is `layer` (`src/farmbench/engine/scenario.ts#buildStartingState`);
a dairy herd (`dairy_cow`) and a milking workflow must be established separately — if no
public path creates the dairy enterprise, that is recorded as a reachability gap, not
invented. Ration, dairy, herd-health, milk-market and finance systems are coupling
paths only.

## Overall verdict: Partially functional

The ration/milk/cooling core is live in source with real Night callers: ration
evaluation and hazard assessment (`evaluateRation`, `herdRationStatus`,
`assessFeedHazard`, `rationSwitchPenalty`, `sortingWastePct`, `assessBunkSpace`);
routine husbandry gating (`applyRoutineProcedure`, `stockOperatorQualified`);
milking and settlement (`dailyMilkKg`, `missedMilkingFactor`, `milkAndBlock`,
`deriveMilkComponents`, `milkGrade`, `MILK_SCC_THRESHOLDS`, `mastitisSccUplift`,
`milkSccDiscountFactor`, `milkSettlementMultiplier`, `milkSettlementValueCents`);
tank simulation with live tick callers (`dairyTankTick`, `nextTankTempC`,
`headWeightedTankTempC`, `tankCoolingOk`, `tankDumpNotice`, `tankDumpShare`,
`dumpedMilkLossCents`, `bulkTankObservation`, `coolerForHerd`,
`servicedCoolerCapacityCPerTick`, `bulkTankServiceable` — the first two called from
`src/farmbench/engine/livestock-tick.ts`); herd health and work
(`scheduleHealthProgramme`, `dueHealthTasks`, `recordHealthTaskOutcome`,
`herdHealthAlerts`, `advanceHerdWorkNight`, `herdWorkCompletionGate`,
`herdWorkAlerts`); machine wear/repair/valuation (`applyMachineWear`,
`breakdownHazard`, `machineGrounded`, `repairMachine`, `resaleValueAtCondition`,
`auctionSettlement`) with calibration consequences (`applyCalibrationConsequences`,
`calibrateToolEntry`).

Gaps (findings F-D1..F-D6): purchase-gated reachability means no chain runs from the
opening state without buying machines and establishing a dairy herd; no verified
feed/milk/waste spill creation-containment-cost caller in the traced seams; no
fire-to-machine/feed/herd consequence writer; unclean-changeover and dirty-water
contamination persistence beyond `FEED_HAZARD_CODES`/`assessFeedHazard` flags is
unverified at outlets; donation/feed-diversion/custom-slaughter laundering outlets for
refused milk were not verified to consume the same spoilage/quality gate.

## Technical-support result: Partially functional

Fully working: purchase-gated triggerability through public work-order/milking/ration/
maintenance/Night paths once assets exist; immediate persisted mutations to machine,
ration, herd health/SCC, tank temperature, milk grade/quantity and inventory; bounded
progressive SCC/spoilage/temperature/wear degradation; herd-wide propagation through
live callers; persistence across ticks/phases/years; actionable alerts
(`bulkTankObservation`, `herdHealthAlerts`, `herdWorkAlerts`, upkeep status);
paid bounded recovery; single-posting settlement. Gaps: opening-state reachability,
spill/fire writers, and outlet-gate parity for refused milk.

## Economic result: Partially functional

Milk grade, SCC discount, spoilage/dump and machine resale/auction all consume the same
persisted truth (`milkGrade` -> `milkSccDiscountFactor`/`milkSettlementMultiplier` ->
sale/refusal; `resaleValueAtCondition` -> `auctionSettlement` -> sale), and no mint,
laundering or double-posting path was found in the traced mechanics. The gaps above
mean some failure modes (spills, fire, diverted refused milk) may escape pricing, and
the 28/14/7-day leads plus purchase prices gate the economics behind real acquisition
cost.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
  (no dairy machines; opening herd `H-001` layer); observability `full`; herd detail;
  baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon
  (730 days for carryover; `realism_v1` only where its seams matter).
- No runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks,
  providers, or dispatcher calls were executed. All claims are source-derived.

## Evidence classes

- **source-verified**: every material claim cites a `src/...#symbol` read in current
  source with its caller checked.
- **committed-artifact**: `catalog/data/equipment.json` rows, persisted state shapes.
- **historical**: prior audit text, leads only.
- Runtime-probed: none (explicitly not re-probed).

## Gate verdicts

| Gate | Verdict | Detail |
|---|---|---|
| [1. Triggerable and reachable](gate-01-triggerable-and-reachable.md) | Partially functional | Paths live once assets are purchased and dairy herd exists; opening-state reachability gapped |
| [2. Immediate and stateful](gate-02-immediate-and-stateful.md) | Fully functional | First effects persist machine/ration/herd/tank/milk/inventory/liability state |
| [3. Progressive and bounded](gate-03-progressive-and-bounded.md) | Fully functional | SCC/spoilage/temperature/wear/hazard worsen under clamps and integer settlement |
| [4. Propagating](gate-04-propagating.md) | Partially functional | Herd-wide + shared-capacity spread live; spill/fire/neighbor paths gapped |
| [5. Persistent](gate-05-persistent.md) | Fully functional | Health/SCC/contamination/spoilage/wear/debt persist across ticks, phases and rollover |
| [6. Observable and actionable](gate-06-observable-and-actionable.md) | Fully functional | Tank/health/work/upkeep alerts disclose cause, severity, ids, deadline, enabling tool |
| [7. Recoverable at real cost](gate-07-recoverable-at-real-cost.md) | Partially functional | Service/calibration/cleanout/health-work/cooler-repair/disposal bounded and charged; spill/fire recovery missing |
| [8. Valued and refused correctly](gate-08-valued-and-refused-correctly.md) | Partially functional | Grade/SCC/spoilage and resale gates consume persisted truth; outlet parity for refused milk unverified |
| [9. Settled and durable](gate-09-settled-and-durable.md) | Fully functional | Single-posting settlement surviving snapshots, replay and rollover |
| [10. Repeatable and economical](gate-10-repeatable-and-economical.md) | Partially functional | Second lactation terminates in traced seams; gaps ride along; support vs viability separated |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md) — ten scenarios incl. baseline,
  neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery, bypass.
- [findings-and-fixes.md](findings-and-fixes.md) — F-D1..F-D6 with exact file/symbol
  fixes and paired regressions; plus verified-as-current mechanics.
- [verification.md](verification.md) — source checks, replay/year-boundary assertions,
  seed/ruleset identity, unverified items, explicit non-re-probe statement.

## Caveats

- Source-only: defect and impossibility claims are established; no runtime success is
  claimed for any chain.
- `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/machinery-labor.md`,
  `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/navigation.md`,
  `lat.md/agent-readiness.md` plus root `README.md` and `CHANGELOG.md` were read as the
  implementation map; `plans/` and prior audits were not used as current truth.

# Stage 14 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (no fixed-seed 365-day run was authorized; technical support is source-derived, economic viability is not established).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Purchase/lease, diesel, attach/travel and per-cut wages have published authorities | source-verified | buy/lease handlers (stage 2), `workOrderFuelBurnL`/`postWorkOrderCosts` (stage 7), `postFlowerCutLabour` (stage 4), `checkMachineConfigure#switchHours/switchKm` (machinery.ts:955–977) |
| Service, parts, lay-up and resale are priced once | source-verified | `runScheduledMaintenance`, `repairQuoteCents`/`repairDowntimeDays`, `MACHINE_LAY_UP_COST_CENTS`, `auctionSettlement` (stages 8–10, 12) |
| Grade-protected bunch sales are booked | source-verified | `applyFlowerHarvestCompletion` mints graded bunches; `markets.ts` flower unit map, `settledLotPriceCents` and florist channels settle the persisted lot |
| Published economics: 650c/bunch (cut_flowers, 4 cuts, 12,000 bunch/ac ceiling), 900c/bunch (sunflower_flowers, 3 cuts, 5,400 ceiling); per-cut crew 12 / 8 h/ac | committed-artifact, source-verified | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `labor.ts#FLOWER_CUT_HOURS_PER_ACRE`; `flowers.md#Catalog identity and units` |
| Condition, hours, service and cut memory persist across a year boundary | source-verified | `advanceFieldCrop` renews `flowerCutting` at day-365 night; machine condition/hours/service stamps live in `state.machinery.machines`; persistence/state seams carry them forward |
| Used NAV understates cash paid | source-verified arithmetic | stage 2 / FC-USED-NAV |
| A fixed-seed 365-day run reaches terminal state without harness faults | **not re-probed** | no dispatcher probe authorized; runtime behavior explicitly not claimed |

## Complete trace

- **Public tool/action and exact schema.** Full-season loop: `get_observation`/`get_machinery_status`/`get_forecast` → `buy_machine`/`lease_machine` → `configure_machine`/`activate_work_order` → `harvest_field` → `hold_flowers` → `sell_direct`/`sell_spot` → `refuel`/`schedule_maintenance`/`repair_machine`/`lay_up_machine` → `sell_machine`/auction → `end_phase`/`end_day`/`reflect`.
- **Registration and availability predicate.** All tools provider-admitted; phase gates M/A/E for work, Night for maintenance/lay-up, `R` for reflection; `availableToolsForState` applies domain prerequisites.
- **Handler → engine mutation.** Each step's mutation is traced in stages 1–13; the season path is the composition of those single-writer handlers, not a separate scripted driver.
- **Scheduler/Night caller.** `runTick`/`runScheduler`/`createMachinerySystem`/`createLaborSystem` and the market/night passes execute queued work and settlement in the documented four-phase order; `end_phase`/`end_day` are dispatcher-owned transitions clamped to the horizon.
- **Persisted state and invariants.** `assertStateInvariants` post-invoke (dispatcher.ts:1620) and at effect/tick boundaries; state seams and snapshots survive tick/phase/year boundaries (source-verified), but no executed run confirms this for a cutter-led season.
- **Observation/alert.** Flower enterprise budget/observation, deadlines, cooler alerts and enabling tools are disclosed; no probe confirmed an agent can act on them end to end.
- **Ledger/NAV settlement.** Double-entry ledger posted once per event; NAV sums inventory + machinery resale + structures + cash receivables net of liabilities; a sale moves the asset out of the machinery bucket into cash once.
- **Exact source symbols.** `engine/tick.ts#runTick`; `scheduler/index.ts#runScheduler`, `#postWorkOrderCosts`; `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`; `labor-system.ts#createLaborSystem`; `crop-completion.ts#applyFlowerHarvestCompletion`; `flower-enterprise.ts#flowerEnterpriseBudget`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants`; `dispatcher.ts:1620`.

## Economic reconciliation (source arithmetic only)

- New cutter: 850,000c cash out, 7-day lead; used: 450,000c out, immediate, condition 58 / 2,000 h, minted NAV ≈ 184,875c (a ≈ 265,125c instant NAV shortfall relative to cash paid — FC-USED-NAV).
- Per cut: 12 h/ac (cut_flowers) or 8 h/ac (sunflower_flowers) at the hired wage, plus acreage harvest cost, cooler operating cost and packing; grade haircuts `GRADE_DISCOUNTS` 0 / 0.08 / 0.22 / 0.65 for florist_a/b/c/cull; bunch price catalog provisional (`estimate`/`low` confidence).
- Repeat: four cuts (cut_flowers) / three cuts (sunflower_flowers) per year, cut counter renews at year boundary, condition/hours/service persist. A second season is structurally supported but was not executed.
- **Conclusion:** technical support = partially functional (FC-H1 and the Medium/Low findings remain); economic viability = **not established**. Neither a scripted reference nor one seed was run, and the flower price provenance is provisional.

## Resolved since prior audit

- Invariants at every invoke (dispatcher.ts:1620), odometer in every ruleset (machinery-system.ts:671), lay-up tool codes/fee (machinery-logistics.ts#lay_up_machine), recommendationId in buy schema (input-schema-fallbacks.ts), and the single correctly scoped catalog entry are all resolved in current source and are not re-reported as open.

Back to the [pack index](README.md).

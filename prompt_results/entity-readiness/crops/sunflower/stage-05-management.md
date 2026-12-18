# Stage 5 — Management practices: best and worst (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Warm prepared seedbed, downforce, 22,000 seeds/ac population factor | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `crop-completion.ts:1027-1058`; `seed-populations.ts` | source-verified |
| 143 L/ha FS25 planting rate | `sunflower.json#fs25_reference_seed_rate:40-43`; `observability.ts:1789-1790` labels it "provenance-only FS25 rate; not used for planted population" | source-verified |
| Scouting-before-spray, label/PHI/REI, resistance gates | `crop-operations.ts#applySprayWorkOrder`; `application-constraints.ts`; `crop-interventions.ts#reiEntryOutcome:17` | source-verified |
| No-till field refuses a `till` order | `crop-operations.ts#applyFieldOperationCompletion`; `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason` (`lat.md/crops.md#Tillage strategy`) | source-verified |
| Mulch/no-till residue credit reaches state | `timing-curves.ts#MULCH_BONUS_CROPS:1146`; `crop-completion.ts#establishmentBonusPct` | source-verified |
| Hive is a real capacity input that boosts yield | `apiary-contracts.ts` (contracted colonies); `agronomy.ts:1393-1412` effective hive count; `bees.ts#pollinationFactor:688` | source-verified |
| Header scope covers sunflower; unmatched header prices loss, not silent acceptance | `equipment.json:828`; `machinery.ts#headerCoversCrop:984`; `harvest.ts#headerMismatchOutcome:453` | source-verified |
| Combine settings inside `COMBINE_SETTING_WINDOWS` | `machinery.ts#COMBINE_SETTING_WINDOWS:1703`; `harvest.ts#combineLossFromSettings:354` | source-verified |
| Bee-hazard at flowering with hives priced | `crop-quality.ts#beeHazardYieldFactor:2078`; `crop-completion-harvest.ts:1235` | source-verified |
| Blocked work stays recoverable (bind or queue with actionable activation path) | `scheduler/work-orders.ts`, `scheduler/capacity.ts`, `registry-work-order-activation.ts#checkMachineConfigure:1462` | source-verified |

## Complete trace

- **Public tool / action + schema:** `plant_field`, `spray_field`, `fertilise_field`,
  `harvest_field`, `manage_bees` / apiary contracts, `scout_field`, `set_tillage_system`,
  `start_work_order` (activation). Schemas admit `machine_id`, `operator_id`, `headerId`,
  combine settings, `zoneId`/`zones[]`, `replant`, and caller flags with aliases normalized
  (`normalizeToolArgKeys`).
- **Registration / availability:** field-work verbs in `tools/registry/field-work.ts#fieldWorkToolEntries`;
  require qualified machine/operator/capacity, inventory/cash, certifications (e.g. pesticide
  applicator) and phase window; `availableToolsForState` hides inapplicable verbs.
- **Handler / engine mutation:** `applyPlantCompletion` applies seedbed/setup/downforce,
  population and final stand; `applySprayWorkOrder` validates product ids against the label
  register, checks PHI/REI and stamps resistance; `applyFieldOperationCompletion` refuses a till
  order on no-till and applies residue retention; hive contracts add effective colonies used by
  the flowering and harvest pollination gates.
- **Scheduler / Night caller:** work orders bind or queue (`readyTick`), `start_work_order`
  activates; the agronomy tick and harvest completion settle the effects; Night enforces
  deferred upkeep and pest/pressure accrual.
- **Persisted state / invariants:** orders with effect union/once-keys, seed/labour/machine
  consumption, crop stand quality history, field seedbed/tillage policy; `assertStateInvariants`
  checks order/resource holding status and non-destructive retries.
- **Observation / alert:** `get_field_status` publishes seedbed/pollination status and enabling
  tools; spray-resistance alerts; bee-hazard risk; header mismatch is disclosed before booking.
- **Ledger / NAV:** each intervention posts once per order id (seed, fertilizer, spray, custom
  hire, hive), so a failed/queued order is not paid-and-forgotten; rejected work rolls back.
- **Exact source symbols:** as in matrix.

## Notes

- Worst practice is modelled: cold/wet seedbed lowers `plantingSeedbedFactor`; untrafficable
  field blocked by `soil.ts#isTrafficable` with `soilTrafficabilityReason`; out-of-calibration
  planter/sprayer and off-window combine settings price yield/grade loss; spraying insecticide at
  flowering with hives triggers `beeHazardYieldFactor`; a mismatched header triggers
  `headerMismatchOutcome` (18% field loss + 5% dockage) unless explicitly acknowledged.
- The 143 L/ha figure is provenance-only by design (not silently applied as a planted
  population); this is disclosed rather than a dead advertised capability.
- Runtime not probed.

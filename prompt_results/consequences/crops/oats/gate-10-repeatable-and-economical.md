# Gate 10 — Repeatable and economical

Verdict: **Functional (with F7 as the one seed-unit friction).** A second season
is reachable via `terminate_crop`/harvest, guard paths fail safely, and support
costs are separate from viability. No harness fault was found in source.

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon
(730-day second-season check). Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `terminate_crop`, `end_day`/`advance_one_day`, `sell_spot`/`sell_direct`, `manage_storage`, `order_input` (seed), `get_replant_advice`. |
| Registration and availability predicate | `TOOL_REGISTRY`; phases; `plant_field` >= 20% target seed floor, population band warnings. |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, `fieldWorkToolEntries`, `storageToolEntries`, `marketsToolEntries`. |
| Engine mutation | New `cropStand` per season; `fieldHistory` rows; seed debit; rotation quality (`plantingRotationQuality`); `weedSeedbank`/`compaction` carry; guard refusals (`FIELD_CROP_WORK_PENDING`, `FIELD_OCCUPIED`, `COLD_SEEDBED_ZERO_YIELD`, `FROST_RISK`, `REPLANT_REQUIRED`, `INSUFFICIENT_INVENTORY`). |
| Scheduler / Night caller | `runTick`; scheduler order lifecycle; `assertStateInvariants`; instance budget/limits. |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `field.soil`, `field.weedSeedbank`, `field.compaction`, `inventory`, `ledger`, `finance`. |
| Observation / alert | `get_upcoming_obligations`, `get_replant_advice`, `crop:*` alerts, `plantingWindowDeadlines`. |
| Recovery action | `plant_field`, `harvest_field`, `terminate_crop`, `manage_storage`, `order_input`. |
| Buyer / disposal gate | Gate 8. |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav`, `scoreFarmRun`. |
| Exact source symbol | `crop-completion.ts#applyCropWorkOrderCompletion`; `crop-zones.ts#plantZone`; `scheduler/index.ts`; `scoring.ts#scoreFarmRun`; `state/invariants.ts#assertStateInvariants`; `registry-work-order-planting.ts` `plant_field` guards. |
| Evidence class | `source-verified`. |

## Repeatability / guard paths

- **Second season:** after `harvest_field` or `terminate_crop`, the field is
  free; `plant_field` accepts the same crop again (rotation policy only if
  strict) and consumes seed again. `fieldHistory` records the prior season
  (only if harvested; F1).
- **Floors:** `seedPopulationOutcome` refuses < 20% of target seed rate
  (`VALIDATION_ERROR`), refuses unknown crops (`UNKNOWN_CROP`), reports out-of-band
  populations as warnings (`population_out_of_band`).
- **Seed inventory gate:** a plant order with no matching seed lot returns
  `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` (no free seed).
- **Frost / cold gates:** `FROST_RISK` requires an explicit override; a zero
  predicted seed quality returns `COLD_SEEDBED_ZERO_YIELD`.
- **Cash:** `manage_storage` aeration returns `INSUFFICIENT_FUNDS` when cash is
  short; seed expense and operation costs cannot overdraw silently.
- **Harness:** no throwing path was found for a valid oats flow; the main
  remaining friction is `seedUnits` whole-number validation (F7).

## Economics (source-derived)

- 90 bu/ac ceiling × 400¢/bu × 40 ac = `1,440,000¢` gross ceiling before final
  stand (0.85 → 76.5 bu/ac ceiling) and losses.
- Seed: 2.5 bu/ac × 40 ac = 100 bu ⇒ `100 × 45¢ = 4,500¢` at the `seed-oats`
  SKU; without inventory, provisional 10% of gross = `144,000¢`.
- Uncontracted sale: `CONTRACT_FALLBACK_FACTOR = 0.8` on the lot value.
- Drying: 13% gate vs 16% severe; `propane_gal_per_bu_per_point = 0.014`; the
  drying fee rate falls back to 8¢/bu/pt (catalog `null` for oats).

## Coverage caveats

- No live run was executed; values above are source-derived, not scored.
- `plant_field` requiring whole-number `seedUnits` only affects odd acres (F7).

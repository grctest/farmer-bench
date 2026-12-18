# Gate 4 — Propagating (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; the dry-bean predecessor row is a two-season (730-day) case.

Required proof: *failure reaches neighbouring dry beans/fields, hives, shared capacity/header, bins, buyers and liabilities through real callers.*

**Verdict: PARTIAL (source-verified).** The shared-Sclerotinia host group, the shared corn header, bin mixing/pests, hives and buyer identity gates are real callers. Two propagation paths the prompt names are not modelled: spatial spread from a neighbouring field's inoculum, and host-group inoculum inside the infection-pressure term (F7).

| Trace field | Record |
|---|---|
| Public tool/action and schema | `plant_field` (next season), `harvest_field` (`headerId`), `store_grain`, `manage_bees`, `sign_specialty_contract`, `sample_lot`, `record_isolation`. |
| Registration and availability predicate | as Gate 1. |
| Handler | planting/harvest/storage/apiary/specialty registries. |
| Engine mutation | `crop-quality.ts#rotationPathogenPressure` (host group), `#refinedRotationQualityFactor`; `field-history.ts#unharvestedCarryoverFitnessFactor`; `crop-zones.ts#cropWeatherStress` inoculum; `harvest.ts#headerMismatchOutcome`; `storage-logistics.ts#binMixingSpoilageShare`, `#storagePestNightGrowth`, `#storagePestBuyerGate`; `bees.ts#effectiveHives`, `#rentedHivesForField`. |
| Scheduler/Night caller | agronomy Night management quality; market-system Night storage; apiary Night. |
| Persisted state | `field.fieldHistory` (4 seasons), `field.cropQuality.settledPestProfileId`, lot `storageQuality.storageLossPct`, `pestContaminated`, structures `pestPopulation`, apiary contract seams, lot/field `specialtyIdentity`. |
| Observation/alert | head-rot and infection alerts; pest/contamination reads in storage status; specialty gate failures name `sample_lot`. |
| Recovery action | Rotate away, clean/baited bins, cancel/move hives, file identity documents, pay liens. |
| Buyer/disposal gate | `settledLotPriceCents` identity/programme gates; storage-pest buyer gate; lien sale guard. |
| Ledger/NAV settlement | rotation haircut flows through stand quality → lot value; storage losses post to `storage`/`heating`; specialty premium or refusal; lien blocks sale. |
| Exact source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652: `sunflower: 'sclerotinia'`, `dry_bean: 'sclerotinia'`), `#ROTATION_INTERVAL_YEARS` (1680: sunflower 2, dry_bean 3), `#rotationPathogenPressure` (1722), `#refinedRotationQualityFactor` (643, host multiplier at 675); `pests.ts#PEST_PROFILES.dry_bean_sclerotinia` (490, `cropIds: ['dry_bean','sunflower']`), `#CROP_SPRAY_WINDOWS` (1351); `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689), `#unharvestedCarryoverFitnessFactor` (745); `crop-zones.ts#cropWeatherStress` inoculum (same-crop only); `equipment.json` `corn_header_8row` crop scope `['corn','corn_early','sorghum','sunflower']`; `bees.ts#effectiveHives` (781), `#rentedHivesForField` (803). |
| Evidence class | source-verified; equipment scope committed-artifact. |

Propagation verdicts:

| Path | Verdict | Evidence |
|---|---|---|
| Sunflower → following dry bean (and reverse) | **Live, partial** | Host group drives `1 − 0.08 × rotationPathogenPressure` on Night management quality (`crop-quality.ts:675`) and the shared pest profile; an unharvested dry-bean marker also penalises a sunflower successor through the host group (`field-history.ts:745`). But `rotationAcceptance` for planting reads same-crop years only, and infection-pressure inoculum counts same-crop history only (`crop-zones.ts`), so a preceding dry bean does not raise sunflower's head-rot infection pressure. |
| Shared machine/header | **Live** | `corn_header_8row` is the only starting header scoped to sunflower; a grain header harvest is an incompatible header priced at 18% loss + 5% dockage (`HEADER_MISMATCH_LOSS_PCT`, `harvest.ts:436`). Combine wear, fuel and calibration are shared. |
| Hives | **Live** | On-farm colonies count farm-wide through `effectiveHives`; rented colonies are field-seamed through `rentedHivesForField`; contracts and deposits are once-keyed (`apiary-booking-fee.ts`). |
| Bins | **Live** | Wet-into-dry mixing raises spoilage share; storage pests grow, contaminate co-stored lots and gate sale. |
| Buyers | **Live** | Specialty identity gates, grade caps and lien guards all read persisted lot state. |
| Neighbouring fields (spatial inoculum) | **Not modelled** | Pathogen pressure reads the field's own history; `OFF_FARM_SPREAD_SCOPE` documents neighbours as standing-only. This is a documented scope boundary, not a hidden reset. |
| Liabilities | **Live** | Operating line, term loans and obligations persist and are marked in NAV. |

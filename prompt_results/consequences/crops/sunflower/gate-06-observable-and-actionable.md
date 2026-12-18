# Gate 6 — Observable and actionable (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; `realism_v1` for the pollination/head-rot weather seams.

Required proof: *frost, head-rot, pollination and self-heating alerts disclose cause, severity, ids, deadline and enabling tool before loss.*

**Verdict: PARTIAL (source-verified).** Head-rot, bird, shatter, infection, flowering-heat, replant, wet-limit and silo-heating disclosures exist with resolvable enabling tools. The deadline-bearing Sclerotinia spray window and a harvest-window lateness alert are missing for sunflower, and pollination is a projection rather than an alert.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `get_notices`, `get_crop_guide`, `get_replant_advice`, `get_wildlife_status`, `get_storage_status`. |
| Registration and availability predicate | read-only `observe` entries, phase `'*'` (`tools/registry/observability.ts`). |
| Handler | `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#fieldDecisionProjection`; `tools/registry/observability.ts`. |
| Engine mutation | none (read-only). |
| Scheduler/Night caller | Night notices written by `market-system.ts` and agronomy are read next morning. |
| Persisted state | `cropStand.infectionPressure`, `leafWetnessHours`, `shatterPct`, `qualityHistory`; lot `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality`; notices. |
| Observation/alert | See table below. |
| Recovery action | Each alert names a tool. |
| Buyer/disposal gate | n/a (advisory). |
| Ledger/NAV settlement | none (advisory only); `settlementInput: false` on projections. |
| Exact source symbols | `observe-alerts.ts#fieldDecisionProjection` (3420+), head-rot block (1408–1425), bird block (1455–1470), shatter block (1375–1390), infection alert (1398), flowering-heat alert (1360), `pests.ts#cropSprayWindowAlert` (1395), `storage-logistics.ts#siloHeatingRisk`, `market-system.ts` `NOTICE-SILO-HEATING-*`, `NOTICE-WET-LIMIT-*`; `enabling-tool-integrity.ts#validateRegisteredToolReference`, `observe-alerts.ts#noticeEnablingTool`. |
| Evidence class | source-verified. |

Earliest actionable alert per failure:

| Failure | Earliest disclosure | Enabling tool | Verdict |
|---|---|---|---|
| Late planting | `outside_catalog_window` warning at order time; `planting_window` deadline with late tiers; `get_replant_advice`; `FROST_RISK` at planting | `plant_field`, `get_replant_advice` | Live, but the `planting_window` deadline only materialises when the field's zones/history name a crop (`work-order-planning.ts#cropIdsForField`) |
| Frost | `FROST_RISK` at planting and harvest with `qualityRisk`; Night frost kill sets `failed` + `deathCause`; flowering-heat alert | `harvest_field` (override), `get_field_status` | Live |
| Head rot | `crop:head_rot:<field>` at pressure > 0 (high ≥ 0.5) | `spray_field` | Live, but **no deadline**: `CROP_SPRAY_WINDOWS` has no `sunflower` row even though harvest prices the dry-bean window (F5) |
| Pollination | `fieldDecisionProjection.pollination` during flowering with `shortfallPct`, `requiredHivesPerAcre` and `manage_bees` | `manage_bees` | Projection only; no severity alert |
| Bird damage | `crop:bird_damage:<field>` at ≥5% (high ≥15%) | `install_wildlife_control`, `harvest_field` | Live |
| Standing shatter | `crop:standing_shatter:<field>` at ≥5% (high ≥15%) | `harvest_field` | Live |
| Self-heating bin | `NOTICE-SILO-HEATING-*` with realized loss cents and `manage_storage`; `NOTICE-WET-LIMIT-*` | `manage_storage` | Live |
| Drying dead end | spot sale `ELEVATOR_REJECTED` names `manage_storage:dry_batch`; `dry_batch` returns `NON_GRAIN_LOT` with `enablingTool: store_grain` | `manage_storage` | **Broken remediation hint** (F1) |
| Harvest window lateness | Only the non-blocking `outside_catalog_window` warning at booking; `get_crop_guide` publishes the window | `harvest_field` | No proactive alert |

Enabling-tool integrity: every hint above is a registered tool name, and `noticeEnablingTool` normalises hints through `validateRegisteredToolReference`, so no alert points at a phantom tool. The defect is not a phantom name; it is that `dry_batch` cannot act on the lot it is named for.

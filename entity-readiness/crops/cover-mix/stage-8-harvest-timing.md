# Stage 8 — Harvest timing: right, "too early", "too late"

For a terminated crop, "harvest" means spring termination at the right biomass stage to maximise N credit and residue while preventing seed set/regrowth; too early means small credit, too late means weed/delayed following crop. This stage checks whether a termination window is published and whether `terminate_crop` / `grazeCoverCrop` bind resources and change soil/residue state.

## Persona question

Can an agent know the spring termination window, bind a machine/operator to termination, and choose grazing as an alternative that returns manure to the field?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Termination window published in `get_field_status` | source-verified | `observability.ts#getFieldStatus:250-362`; `catalog/data/crops/cover_mix.json:48-50` (`harvest.kind:'season', season:'spring'` — no date range) | **Fail (CM-05)** |
| `terminate_crop` binds machine/operator or queues with activation path | source-verified | `registry/field-work.ts#terminate_crop:337-343` description; `registry-work-orders.ts#createTerminateWorkOrder:1412`, `#maybeActivateCropWorkOrder:1453` | Pass |
| `terminateIntercrop` bonds machine/labour and changes soil/residue | source-verified | `engine/intercropping.ts#terminateIntercrop:354-402` (direct state mutation, no machine binding); `get_intercrop_status` `terminationEligible` via `#coverTerminationReady:405` | Partial (companion only) |
| Termination changes residue/soil state rather than notice | source-verified | `crop-operations.ts#applyCoverTermination:983-997` (zero N/residue for stand with no biomass) | **Fail (CM-02)** |
| `grazeCoverCrop` returns manure/biomass to field | source-verified | `intercropping.ts#grazeCoverCrop:295-331` (companion forage only); requires livestock (`registry/intercropping.ts:53`) | **Fail (CM-12)** |
| Too-early/too-late consequences modelled | source-verified | `INTERCROP_MIN_TERMINATION_AGE_DAYS:72` (companion only); no cover-stand termination timing window or penalty | Fail |

## Full trace

- **Public tool/action + schema:** `terminate_crop` (`field_work`, phase `M/A/E`, `field_id|fieldId`, optional `machine_id`/`operator`), `activate_work_order`, `terminate_intercrop` (`fieldId`), `graze_cover_crop` (`fieldId`/`herdId`/`days`).
- **Registration/availability predicate:** `tools/registry.ts#REQUIRED_TOOL_ARGS:282`, `#TOOL_REGISTRY:380`; `graze_cover_crop` available only when `state.livestock.length>0` (`registry/intercropping.ts:53-54`); `terminate_crop` always in `M/A/E`.
- **Handler:** `createTerminateWorkOrder` (`registry-work-orders.ts:1412`) checks a stand exists, builds `terminate_cover` order; in standard runs returns `proposed` unless machine+operator supplied. `terminateIntercrop` checks `coverTerminationReady` age ≥ 30 days and applies banked N+residue for companion crops.
- **Engine mutation:** scheduler completion (`scheduler/index.ts:1623`) → `applyCoverTermination` (`crop-operations.ts:963`) clears stand, credits `coverCropNitrogenCredit(field.forageKgHa ?? field.residueKgHa ?? 0)` = 0 for a planted cover_mix stand, adds residue = biomass × 0.6 = 0, cuts weed bank ×0.85, no compaction relief, no service credit.
- **Scheduler/Night caller:** `scheduler/index.ts:1623,1674`; no Night termination scheduler for cover_mix.
- **Persisted state + invariants:** work order status transitions; `state/invariants.ts:89`; `field.intercrop` seam for companion termination.
- **Observation/alert:** `get_intercrop_status` publishes `terminationEligible`, `minimumTerminationAgeDays`, `alerts` for companions (`intercropping.ts:155-160`); no such read for cover_mix stand.
- **Ledger/NAV settlement:** companion termination cost 0 (`intercropping.ts:400`); cover-stand termination posts nothing; no 5,000¢/ac credit (CM-01).
- **Exact source symbols:** `registry/field-work.ts:337`; `registry-work-orders.ts:1412,1453`; `intercropping.ts:72,224,354,405`; `crop-operations.ts:963,994`; `scheduler/index.ts:1623`; `observability.ts:250`; `cover_mix.json:48`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Termination tools registered. |
| Reachable | Pass | Bindable/activatable work order; grazing needs herd. |
| Executed | Partial | Order executes; companion path effective, cover-stand path inert. |
| Effective | **Fail** | No N/residue/service credit for a planted cover_mix (CM-02). |
| Observable/recoverable | **Fail** | No termination window or deadline published (CM-05). |
| Settled/durable | Fail | Nothing carries into next crop. |
| Repeatable/economical | Fail | No economic timing signal. |

## Stage verdict

- Technical support: **Partial / Not functional for cover_mix** — companion seam works; cover-stand termination inert.
- Economic viability: **Not verifiable**.

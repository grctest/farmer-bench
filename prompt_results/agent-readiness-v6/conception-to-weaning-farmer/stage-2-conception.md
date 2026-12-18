# Stage 2 — Conception

**Verdict:** **Partially functional.** Both service routes are implemented and settle fees/conception through engine authorities; the breed handler ignores caller `gestationDays`, reads sire/semen/heat/tank, and is seeded. But the exported `manage_livestock` schema cannot express `herdId`/`method`/`sireId`/`semenSku` (CW-C1), the sync tool cannot express insemination selection (CW-M1), its cap is a lifetime cap (CW-M4), and its description misstates AI timing (CW-M6).

**Evidence frame:** seed `1`; `realism_v1`; `individual`; opening has no breedable herd — buy one with `buy_livestock` (hand-written schema exposes `species, head, housing, housingId, lactating, lactationDay, daysBred`); 365-day horizon.

## Complete trace — `manage_livestock action=breed`

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Registered once at order 81, domain `livestock`, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`. Action `breed` is in `MANAGE_LIVESTOCK_ACTIONS` and the description. **Exported schema omits `herdId`, `method`, `sireId`, `semenSku`, `gestationDays`, `nitrogenTankLevelPct`, `technicianId`** (CW-C1). | `tools/livestock/livestock.ts#livestockToolEntries`; `registry.ts#TOOL_REGISTRY`/`#exportToolSchemas`; `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` | source-verified + committed-artifact |
| Reachable | Livestock ownership gate; dispatcher mirrors `herd_id→herdId` before validation. Bought herd must be mature/conditioned: `BREEDING_WINDOWS` cow `450` days / `2.5`, ewe `240`/`2.5`. | `registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `dispatcher.ts#invokeToolCore` | source-verified |
| Executed | `manageLivestock` → `manageLivestockHusbandry` → `breedLivestock`. Species gate rejects feedlot/layers (`FEEDLOT_NOT_BREEDABLE`); already-bred and rebreeding-too-soon guards; caller `gestationDays` echoed in `ignoredArgs`, authority is `BREEDING_WINDOWS`; `method` restricted to `natural|ai`; `sireId`/`technicianId`/tank read from persisted or caller input. | `registry-livestock.ts#manageLivestock` (251–414); `registry-livestock-husbandry.ts#breedLivestock` (224–677) | source-verified |
| Effective | AI: `conceptionProbability({semenSku, heatDetection, nitrogenTankLevelPct, tMaxC, rhPct})` with `SEMEN_CONCEPTION` 0.45/0.68/0.75, `SEMEN_FEES_CENTS` 1500/3500/6000, tank decay 5 pts/service; seeded `uniform(seed,'livestock',day,rngPhaseCoordinate(year,phase,'ai_conception',herdId))`. Natural uses same authority with `semenSku:'standard', heatDetection:'none', tank:100` on a separate `natural_conception` coordinate. Failure returns unchanged state (AI fee + tank still committed); success sets `breeding:{status:'bred',daysBred:0}` and appends a `BREED-*` `kind:'parturition'` row with `forecastOnly:true` and rolled `dueYearIndex`. Catalog sire EPDs banked in genetics ledger. | `livestock-ration.ts#conceptionProbability/#SEMEN_SKUS/#SEMEN_FEES_CENTS/#dystociaRisk`; `breedLivestock` (437–676) | source-verified |
| Scheduler/Night | Scheduled `BREED-*` row is forecast only; the real clock is `breeding.daysBred` advanced by Night `advanceHerdGestation`. | `livestock-breeding.ts#advanceHerdGestation` | source-verified |
| Persisted/invariants | `breeding`, `breedingInputs`, `scheduled`, `genetics`, ledger, `finance.cashCents` derived from `accountBalanceCents`; `assertStateInvariants`/`assertLivestock` bound checks. | `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts` | source-verified |
| Observation/alert | `get_herd_status` shows breeding status, daysBred, calvingDue with year; `calving:${herd}:due` alert at ≤14 days; `CALVING_RISK` alert names `manage_livestock` + `requires:'assist_birth'`. | `foundation.ts#herdStatus`; `observe-alerts.ts` (1894–1907) | source-verified |
| Ledger/NAV | AI fee posts `veterinary` debit / `cash` credit; natural service has no fee. Head/value unchanged at service. | `breedLivestock` (461–477) | source-verified |
| Repeatable/economical | Rebreeding guard blocks premature service; failure is non-destructive; retry with fresh heat/semen is allowed. | `breedLivestock` (267–294, 504–526) | source-verified |

## Complete trace — `schedule_sync_protocol`

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Registered once at order 94.9, domain `livestock`, phase `M/A/E`, in `LIVESTOCK_ONLY_TOOLS` (hidden until livestock domain). Exported schema has `herd_id`, `protocol_id`, **no `sireId`/`semenSku`/`nitrogenTankLevelPct`** (CW-M1). | `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries[0]` | source-verified (schema introspection) |
| Reachable | `isSyncProtocolId` validates `ovsynch|presynch|co_synch`; `scheduleSyncProtocol` enforces `breedable` (cow/ewe only), `isBreedingReady`, cash, 8-record cap, one unfinished protocol. | `advanced-reproduction.ts#scheduleSyncProtocol` (157–228) | source-verified |
| Executed | Tool handler maps `herdId`/`herd_id`, `protocolId`/`protocol_id` and calls engine; fee 26,000/32,000/38,000¢ posted `veterinary`/`cash`. | `tools/registry/advanced-reproduction.ts` (27–43); `advanced-reproduction.ts#pay` (136–155) | source-verified |
| Effective | Persists `SyncProtocolRecord` with `aiYearIndex`/`aiDay` computed from `monthDayToOrdinal + daysToAi` (10/14/7), `completed:false`; `advanceReproductionNight` resolves at or past AI date on the `breeding.conception` stream with efficacy 1.05/1.0/1.1, and only sets `bred` when the herd is still open. | `advanced-reproduction.ts#SYNC_PROTOCOLS`, `#scheduleSyncProtocol` (189–203), `#advanceReproductionNight` (232–334) | source-verified |
| Scheduler/Night | Live caller `labor-system.ts#runNightDomainPasses` line 532. No `insemination` argument is supplied (CW-M1). | `engine/labor-system.ts:532` | source-verified |
| Persisted/invariants | `herd.advancedReproduction.protocols`, ledger/cash; cap enforced by `invariants-extra.ts#assertExpansionState`. | `engine/state/invariants-extra.ts` | source-verified |
| Observation/alert | `get_advanced_reproduction_status` (order 94.92, phase `*`, readOnly) returns all herds' seams with no `herd_id` filter (CW-L4); `advancedReproductionAlerts` names that status tool. Pending AI is disclosed. | `advanced-reproduction.ts#advancedReproductionAlerts` (485–523) | source-verified |
| Ledger/NAV | Protocol fee posted once; no head/value at booking. | `advanced-reproduction.ts#pay` | source-verified |
| Repeatable/economical | Second unfinished protocol refused; but completed records are never pruned, so an eighth booking permanently closes the herd (CW-M4). | `scheduleSyncProtocol` (178–184) | source-verified |

## Findings touching this stage

**CW-C1 (Critical)** · **CW-H2 (High, bought-bred shortcut)** · **CW-M1 (Medium)** · **CW-M4 (Medium)** · **CW-M6 (Medium)** · **CW-L4 (Low)** · **CW-L7 (Low, stale comment)**.

## Gate result

Breed: Exposed **FAIL** · Reachable **PASS** · Executed **PASS** · Effective **PASS** · Observable **PASS** · Settled **PASS** · Repeatable **PASS**.
Sync: Exposed **FAIL** (insemination keys) · Reachable **PASS** · Executed **PASS** · Effective **PASS** · Observable **PASS** · Settled **PASS** · Repeatable **FAIL** (lifetime cap).

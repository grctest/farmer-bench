# Stage 1 — Orientation (welfare report, herd status, inspect)

**Stage verdict: fully functional (technical support), source-verified.** The agent can read every welfare component, band, buyer-standard flag and premium multiplier through one registered read tool; the band, eligibility flag and premium are all derived from the same persisted herd score. No runtime probe was performed.

## Evidence matrix

| Requirement | Evidence (exact source) | Class |
|---|---|---|
| Public tool / schema | `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts#animalCareEntries`, order 91, domain `livestock`, action `get_welfare`, phase `'*'`). Generated provider schema: `herd_id` alias, read-only keys; `input-schema-fallbacks.ts#fallbackArgKeysFor`. | source-verified |
| Registration & availability | Single entry in `animalCareEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts`). No `available`/`prerequisite` on this read, so provider-visible in all five phases via `providerVisibleTools()` (line 968). | source-verified |
| Handler | `animal-care.ts` lines 884–918: with `herdId` → `herdWelfare(state, herd)`; without → `farmWelfare(state)`; both add `careDutyCoverage()`. | source-verified |
| Engine mutation | None (read-only). | source-verified |
| Scheduler / Night caller | Not a scheduled tool; welfare is recomputed from persisted seams on read. | source-verified |
| Persisted state & invariants | Reads `HerdState.head`, `housingId`/`housing`, `healthPct`, `care`, `scc`, `mastitis`, `procedures`, `feedLot`, `waterQuality`, `creepZoneWarmed`, `yardSiting`; `FarmState.housings`, `state.livestock`. Validated by `engine/state/invariants.ts#assertStateInvariants` (line 127) and livestock invariants. | source-verified |
| Observation / alert | `get_herd_status` (`tools/registry/foundation.ts` lines 137, 488, 514) publishes `careStatus` ages, `neglected`, `reasons` and `careDutyCoverage`. `engine/observe-alerts.ts#herdDecisionProjection` (line 4146) publishes `welfare.{score, band, premiumMultiplier, eligible, components, issues}` from the same `herdWelfare`. | source-verified |
| Ledger / NAV | Read-only; no posting. | source-verified |
| Companion read | `manage_livestock` (`tools/livestock/livestock.ts` lines 92–100; order 81, domain `livestock`, action `manage`, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`) accepts `inspect`; `MANAGE_LIVESTOCK_ACTIONS` line 3598. | source-verified |

## Complete trace

**Score construction (`src/farmbench/engine/livestock-welfare.ts`).** `herdWelfare` (line 93) builds one 0–100 `score`:

- `spaceScore` 25/20/10/0 as `head / HERD_HOUSING_CAPS[species]` crosses 0.6/0.85/1.0 (lines 98–107).
- `housingScore` from the bound `HousingState.kind` via `HOUSING_GUIDE_MATRIX` (20 for freerange/pasture, 12 for confinement), or from `herd.housing === 'range'` when no facility exists (lines 109–119).
- `facilityScore` (bunk/trough/creep, max 10) from `housingFacilityDefaults` plus persisted herd seams (lines 123–141).
- `healthScore = round(healthPct * 0.2)` (line 59).
- `beddingScore` 10/6/3 — **the stale-bedding downgrade only applies when `isLitter` (layer/broiler)** (lines 146–154). See finding WP-08.
- `sccScore` for dairy from `MILK_SCC_THRESHOLDS` (lines 156–164).
- `careScore` from `careStatus.healthPenaltyPerDay`, adjusted by facility and yard siting (lines 166–193).
- `procedurePoints = round((husbandryProcedureScore(...) - 0.5) * 6)` (lines 195–204).

**One authority for all three buyer signals.** `welfareBand(score)` (line 64) names excellent ≥85 / good ≥65 / acceptable ≥50 / poor ≥30 / cruel; `meetsMinimumStandard = score >= WELFARE_MINIMUM_STANDARD` (line 212, constant 50 from `livestock-constants.ts#WELFARE_MINIMUM_STANDARD`); `premiumMultiplier = welfarePremiumMultiplier(score)` (line 213). `welfarePremiumMultiplier` (line 74) discounts below 50 (`0.9 + score/50*0.1`) and pays `1 + max(0,(score-65)/35)*0.08` above; `WELFARE_PREMIUM_FLOOR = 65`, `WELFARE_MAX_PREMIUM = 0.08` (lines 24, 27). **Source-verified:** the buyer-standard flag and premium cannot diverge — they are computed from one `score` in one function.

**Farm roll-up.** `farmWelfare` (line 240) head-weights herd scores, returns `averageScore`, `band`, `minimumScore`, `belowStandardCount`; empty farm returns 100/excellent (lines 252–261). `farmMeetsWelfareStandard` (line 283) is `belowStandardCount === 0`.

**Live callers that gate vs merely report (source-verified).**

| Symbol | Live caller(s) | Role |
|---|---|---|
| `welfarePremiumMultiplier` | `registry-livestock.ts#sellLivestock` line 2795 (price), `registry-livestock-sales.ts#sellLivestockProduct` line 1073 (price), `registry-livestock-depth.ts#auction` line 411 (price) and line 787, `livestock-processing.ts#processorDeliveryAcceptance` line 1016 and `#processorTransportSettlement` line 1140 (price), `observe-alerts.ts` line 4201, `markets.ts` line 2000 | **gates price** on every live/product/processor outlet; reported in observation |
| `farmMeetsWelfareStandard` | `certifications.ts` line 460 (livestock certification premium gate); `registry-livestock-depth.ts` lines 603/614/888 (readout only) | **gates certification premium**; reported elsewhere |
| `welfareBand` | `get_welfare_report`, `herdDecisionProjection`, `farmWelfare` | report only |
| `WELFARE_MINIMUM_STANDARD` | sale gate's processor floor (`livestock-processing.ts#DELIVERY_WELFARE_FLOOR` line 481, then lines 911, 975, 1134–1135), `livestock-health.ts` lines 425/456 | **gates processor delivery and meat grade** |

**Schema parity note.** `TOOL_BY_NAME` is a frozen index that throws on duplicate registration (`tools/registry.ts`), so there is no shadow `get_welfare_report`. `exportToolSchemas()` (line 1157) and `providerVisibleTools()` (line 968) project the single entry. Schema-only claims are static; no dispatcher call was issued.

## Stage findings

- WP-08 (Low) originates here and in `care.ts`/`livestock-welfare.ts`: see `findings-and-fixes.md`.
- Orientation itself has no defect.

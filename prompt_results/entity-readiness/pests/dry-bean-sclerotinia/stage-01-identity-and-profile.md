# Stage 1 — Identity and profile

Verdict: **fully functional** (one source-verified Low provenance finding, DBS-04).

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
No runtime probe; all evidence is `source-verified` unless noted.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | single `PEST_PROFILES` entry; no placeholder/shadow registration of a pest profile (profiles are engine data, not tools) |
| Reachable | pass | profile selected by `profileForCropState` from state crop/stage; scouting resolves it for both hosts |
| Executed | pass | `profileForCropState` is called by agronomy, crop-zones, harvest settlement, scouting and advisory paths |
| Effective | pass | profile supplies max loss, cost, efficacy, wetness threshold to settlement and alerts |
| Observable / recoverable | pass | `scout_field` publishes profile id, degree days, threshold; see caveat DBS-04 on provenance |
| Settled / durable | pass | `field.cropQuality.settledPestProfileId` persisted at Night (`agronomy.ts#createAgronomySystem`, lines 2066–2080) |
| Repeatable / economical | pass (static) | same seed yields same profile choice; economics reported separately in Stage 11 |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Exactly one profile with the entity id and magnitudes | `src/farmbench/engine/pests.ts#PEST_PROFILES` lines 492–506 | source-verified |
| Hosts are dry_bean and sunflower; no other profile claims either host | `pests.ts#PEST_PROFILES` — grep of all `cropIds` shows only line 496 includes both | source-verified |
| Susceptible stages gate pressure | `pests.ts#PEST_PROFILES.dry_bean_sclerotinia.susceptibleStages = ['flowering','grain_fill']`; enforced by `profileForCropState` lines 550–556 and `pestPressureComponents` `agronomy.ts` lines 974–984 | source-verified |
| Single profile-selection authority | `pests.ts#profileForCropState` lines 517–564; used by `field-work-advisory.ts#pestProfileForCrop`, `crop-zones.ts`, `crop-completion-harvest.ts`, `agronomy.ts` | source-verified |
| Scouting exposes state-derived numbers | `src/farmbench/engine/scouting.ts#scoutingTruth` lines 57–96; `src/farmbench/tools/registry/field-work.ts#scout_field` handler lines 748–840; `field-work-advisory.ts#pestEpidemiologyAdvice` lines 116–288 | source-verified |
| Profile magnitudes are plan-derived estimates but not provenance-tagged | `pests.ts` lines 308–311 comment ("provisional extension-service magnitudes pending calibration") and line 491 comment; no row in `catalog/provisional.ts#PROVISIONAL_REGISTER` or `catalog/source-register.ts#SOURCE_REGISTER` (grep returns none) | source-verified |

## Complete trace

- **Public tool / action & schema:** `scout_field` (`field_work`, phase `*`, order 17.5) in
  `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` lines 696–705.
  Its provider schema is assembled by `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  (lines 844–905) via `fallbackInputSchema`/`withRequiredArgs` and exported by
  `#exportToolSchemas` (lines 1157–1218); aliases are normalized by
  `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` before dispatch.
  No schema/defect finding: the handler reads `fieldId`/`field_id`, `zoneId`/`zone_id`
  and the advisory path reads only state/catalog-derived inputs.
- **Registration & availability:** `TOOL_REGISTRY` asserts unique names at
  construction (line 910–915); `providerVisibleTools` filters placeholders via
  `isAgentAdmitted` (lines 962–969); `availableToolsForState` (lines 1054–1088)
  applies phase and domain gates — `scout_field` is phase `*`, so it is always
  visible once a field exists.
- **Handler:** `field-work.ts#scout_field` lines 705–857 resolves the profile with
  `pestProfileForCrop` and calls `field-work-advisory.ts#pestEpidemiologyAdvice`,
  which publishes `profileId`, `degreeDayShare`, `leafWetnessHours`,
  `economicThreshold` and `advisoryOnly: true` (lines 257–288).
- **Engine mutation:** none required for identity; the profile is engine data.
- **Scheduler / Night caller:** not applicable; profile selection happens inside
  the agronomy tick and harvest completion (Stage 4).
- **Persisted state / invariants:** `settledPestProfileId` written to
  `field.cropQuality` at Night; validated indirectly through field/quality invariants
  in `src/farmbench/engine/state/invariants.ts`.
- **Observation / alert:** profile shown in `scout_field` report and in
  `pestObservationAlerts` message text (`pests.ts` lines 791–797).
- **Ledger / NAV:** no direct posting for identity; economics flow through Stages 5–6.

## Findings referenced

- **DBS-04 (Low)** — provisional magnitudes not provenance-tagged; see
  `findings-and-fixes.md`.
- **Resolved since prior audit:** the profile is not `provisional: true`, so it is
  not excluded from settlement; `profileForCropState` honours insertion-order
  deterministic tie-break and stage gating, which the prior report relied on but
  did not verify in detail.

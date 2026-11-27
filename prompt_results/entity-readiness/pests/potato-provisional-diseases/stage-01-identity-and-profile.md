# Stage 1: Identity and profile — potato_pvy / potato_blackleg (provisional)

**Verdict: Not functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `PEST_PROFILES` is a single fixed record with the entity key present | `src/farmbench/engine/pests.ts#PEST_PROFILES (98-254)` | source-verified | — |
| `profileForCropState` is the one profile-selection authority; it excludes `provisional` unless a persisted id or explicit include is passed, gates on `susceptibleStages`, and uses insertion order as tie-break | `src/farmbench/engine/pests.ts#profileForCropState (264-311)` | source-verified | PF1/PF2 |
| Weather arithmetic is bounded and validated: degree-days clamp to [base,upper]; rain wetness min(24, precip*2.5), dew min(10, max(0,12-tMin)*(humidity/100)*1.5) | `src/farmbench/engine/pests.ts#pestDegreeDaysForDay (445), #leafWetnessHours (473)` | source-verified | — |
| Disease pressure = thermal*wetness*canopy*(0.6+0.4*inoculum), wetness=(hours-threshold*0.5)/threshold, default threshold 12 | `src/farmbench/engine/pests.ts#diseaseInfectionPressure (504-540)` | source-verified | — |
| `settledPestProfileId` is read but never written by engine code (only hand-built tests write it) | `src/farmbench/engine/crop-completion.ts:147,2190-2192` | source-verified | PF1 |
| Entity profile is present and distinct | `src/farmbench/engine/pests.ts#PEST_PROFILES (see README parameter table)` | source-verified | PF2 |

## Complete trace

- **Public tool / schema:** `scout_field` (field-work.ts:356, phase M/A/E) returns `profileId` at field-work.ts:541; `get_value_added_status` is not a pest tool.
- **Registration / availability:** One entry each; TOOL_REGISTRY:578, TOOL_BY_NAME:635-644, availableToolsForState:714.
- **Handler / engine:** field-work.ts:403-460 -> `pestProfileForCrop` (field-work-advisory.ts:88-104, hardcodes includeProvisional:true) -> `profileForCropState` (pests.ts:264).
- **Persisted state:** Profile id is not written to field state; `settledPestProfileId` has no engine writer (PF1).
- **Observation:** `pestObservationAlerts` (pests.ts:352) wired at observe-views.ts:2903; excludes provisional (PF6).
- **Ledger / NAV:** No capital or cash effect from profile identity itself.
- **Exact symbols:** pests.ts#PEST_PROFILES:98-254, #profileForCropState:264-311; field-work-advisory.ts#pestProfileForCrop:88-104.

## Findings raised in this stage

- PF1
- PF2
- PF9

## Regression proposals

- **Positive:** A direct `profileForCropState` call with an explicit persisted id returns the audited profile with its published numbers.
- **Negative:** The public `scout_field` path on the host crop returns the shadowing profile id (potato: late blight) or a generic guild with no species binding (waterhemp/dry bean).

# Stage 1 — Orientation

## Question

Before committing off-farm work, does the agent's observation surface owner hours, injury/illness status and the `record_ancillary_income` tool?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:7-11` says `record_ancillary_income` enforces the published cap and returns `OK` with capped data, and names `ownerHourConflict` as competing with farm chores. `lat.md/community-welfare.md#Owner work capacity:49-53` says injury records severity/cause/recovery, `ownerStatusPayload` publishes condition/capacity/cause/blocked capabilities to `get_owner_status`, and `buildObservation` adds an `owner` view with alternatives. `lat.md/tools.md#Observations:19-24` promises compact truth including readiness and opportunities; `lat.md/tool-domains.md#Schema fallbacks:31-35` promises handler arguments are expressible in generated schemas.

## What works

- The tool is registered and reachable: `toolRegistered: true`, `availableInMorning: true` in the `--seed 1` probe. `src/farmbench/tools/registry/finance.ts#financeToolEntries` declares `record_ancillary_income` at order 59 with phase `M/A/E`.
- `get_observation` is live (`observationOk: true`) and `get_owner_status` returns `OK` with `unavailable:false`, `condition:'fit'`, `capacityMultiplier:1` on the healthy opening.
- The published owner-injury payload is real when a seam exists (probe `injured.ownerStatusPayload` carries `severity:2`, `cause:'audit-probe'`, `recoveryDaysRemaining:21`, `blockedCapabilities:['heavy_machinery']`).
- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:290-294` does publish a `custom_work` entry naming the tool, with a `requires` string — but only when its availability/relevance gates pass.

## What is broken or missing for an AI agent

- **No owner view on a healthy opening.** The probe's `ownerView: null` and `ownerAlerts: []`: `src/farmbench/engine/observe.ts#buildObservation:1291-1293` omits the `owner` key unless an injury or lifecycle seam already exists; `enterpriseAlerts:1968-1985` only emits `owner:recovery` when one is present. The agent has no pre-booking readout of available hours.
- **The tool is not in the opportunity slice.** `opportunityIds: ['poultry','crop','livestock_processing','herd','health','bootstrap_herd','soil_test','precision']`, `ancillaryOpportunity: null`. `buildObservation:1215-1216` slices only four opportunities while `profit-opportunities.ts#opportunityRelevance:515` gives `custom_work` its 25-point relevance only when `extendedSystems.ancillary` already exists — and that seam is created by `record_ancillary_income` itself at `finance.ts:2036`. A chicken-and-egg gate keeps the tool out of `buildObservation`.
- **Available hours are not observable anywhere.** `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` is a module-private constant (`finance.ts:98`) and no observation or tool publishes it; the only hint is the rejection payload after a failed call (stage 3).
- **The tool description omits the bound.** `finance.ts:1721-1722` advertises phase caps and `NO_OFFER`, not owner hours, injury, or `CAPACITY_EXCEEDED`.
- **The native schema cannot express the wage or the explicit hour check.** `schemaHasOffFarmHours: true` but the provider-facing properties exclude `wageCentsPerHour` and `ownerHours` (see stage 6).

## Fix

1. Add an `offFarm` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `ownerHoursAvailable`, injury/illness status, `record_ancillary_income` as the enabling tool, and the current phase cap.
2. In `src/farmbench/engine/profit-opportunities.ts`, make `custom_work` always available when `finance.cashCents > 0` (`opportunityAvailable:386`) and give it unconditional non-zero relevance so it can reach the four-item slice at `observe.ts:1215`.
3. Extend `src/farmbench/tools/registry/finance.ts:1721-1722` description with `ownerHours`, `wageCentsPerHour`, and `CAPACITY_EXCEEDED`, and add both keys to the generated schema (stage 6).

## Evidence citations

`src/farmbench/tools/registry/finance.ts#financeToolEntries:1714-1722`, `#OWNER_ANCILLARY_HOURS_AVAILABLE:98`; `src/farmbench/engine/observe.ts#buildObservation:1215-1222,1291-1323`, `#enterpriseAlerts:1968-1985`; `src/farmbench/engine/profit-opportunities.ts:290-294,386-388,515-517,526-539`; `--seed 1` probe fields `orientation.{observationOk,opportunityIds,ancillaryOpportunity,ownerView,ownerAlerts,toolRegistered,availableInMorning,schemaHasOffFarmHours}`.

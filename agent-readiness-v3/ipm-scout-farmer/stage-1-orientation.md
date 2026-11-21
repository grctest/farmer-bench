# Stage 1 — Orientation

Can the agent see field truth, scouting history, and pest pressure with honest cost and bounded history before deciding anything?

## Intended behavior

`lat.md/precision-agronomy.md#Scouting` says scouting reveals field truth with cost, owner hours, and bounded history; `#Pest pressure` says degree-day/leaf-wetness models and economic thresholds drive treatment. `lat.md/tools.md#Observations` says `buildObservation` projects the fields, alerts, deadlines and a bounded opportunity list so a text-only agent can act. `lat.md/tool-domains.md#Schema fallbacks` says generated schemas expose real handler arguments so native callers can send them.

## What works now

- All orientation tools are exposed and reachable: 401 tools in `listTools()`; `get_field_status`, `get_observation`, `get_scouting_history`, `scout_field`, `get_profit_levers` all dispatch OK on seed 1. Generated fallback schemas merge `COMMON_TOOL_ARG_KEYS` into every tool (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), so `fieldId`, `focus`, `zoneId`, product/rate keys are all sendable (IPM-13, FIXED).
- `get_scouting_history` returns both per-field records and summaries (`visits`, `latestObservedAt`, `precision`) built by `summarizeScoutingHistory` over a history capped at `SCOUTING_HISTORY_LIMIT = 12` (`src/farmbench/engine/scouting.ts#SCOUTING_HISTORY_LIMIT`, `#summarizeScoutingHistory`). Probe after one paid visit: one record, precision 0.45.
- `scout_field` gives a seeded noisy pest read plus an explicit model decision. Probe at day 71: `weeds 0.21, insects 0.14, disease 0.1, pestQuality 0.821, expectedLossPct 18`, plus `epidemiology.treatment` with `economicThreshold 0.079`, `currentPressure 0.199`, `treat true`. Noise is seeded and ±12% shaped (`src/farmbench/tools/registry/field-work.ts:552-579`), so repeat reads are deterministic, not free ground truth.
- `get_observation` publishes cash, payable wall, work orders, alerts and four labelled opportunities (`src/farmbench/engine/observe.ts#buildObservation`, `:448`).

## What is broken or missing now

- **No IPM opportunity or alert ever appears (IPM-9, Medium).** The probe's four-item slice stayed `poultry, crop, livestock_processing, herd` on day 1 and day 71, including after a paid pest visit and an active crop. `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) contains no `scout_field`, `spray_field`, `release_beneficials` or threshold entry, and `buildObservation`'s slice at `src/farmbench/engine/observe.ts:1142` never rotates by active crop domains. There is no pressure/threshold/resistance alert carrying an `enablingTool` before the treatment window closes, so a text-only agent must discover scouting unaided.
- **Two different scouting seams give different orientation pictures (IPM-2, High).** The paid visit writes `info.scoutingHistory` (`ScoutingRecord` with `costCents`, `ownerHours`, `observation.values`), which `get_scouting_history` reads; the free `scout_field` writes `field.scoutingHistory` (`{id, yearIndex, day, pressure, uncertainty, source, treatment}`), which the spray gate reads. Probe: after a paid visit, `get_scouting_history` showed the paid record, while `field.scoutingHistory[0]` had no `treatment` key at all. An agent cannot tell from orientation which record actually authorizes a spray.
- **The published decision is computed from engine truth, not from the noisy observation (IPM-4, Medium).** `pestEpidemiologyAdvice` receives `quality` from `fieldPestQuality` and sets `pressure = 1 - quality` (`src/farmbench/tools/registry/field-work.ts:1423`), while the published `weeds/insects/disease` use `noiseFor(...)` (`:565-579`). Sensors and subscriptions tighten only the displayed numbers, never `treat` or `economicThreshold`. The "noise" is decorative with respect to the decision.

## Exact fixes

1. **IPM-9:** add `visibleProfitOpportunities` entries for `scout_field` (requires an active crop stand), `spray_field` (requires a fresh above-threshold scout), and `release_beneficials`; rotate the four-item slice in `buildObservation` by active domains. Add a pre-expiry pest alert with `enablingTool:'scout_field'` when a field has no scouting record inside the 45-day gate window.
2. **IPM-2:** make `toScoutingObservationState` (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`) carry the same `treatment` decision as the free path, or have `sprayThresholdBlock` derive its decision from `info.scoutingHistory` noisy `pressure` instead of `field.scoutingHistory[].treatment`. Expose the source seam in `get_scouting_history` so the agent sees which record gates spraying.
3. **IPM-4:** compute `pestEpidemiologyAdvice` from `observedQuality` plus a published uncertainty band, or label `treatment` explicitly as an engine model estimate distinct from the scouted observation; add a regression asserting that a sensor-fidelity upgrade can move `treat` near a threshold.

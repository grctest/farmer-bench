# Stage 1 — Orientation

Intended behavior: at the start of a season the agent should be able to see required certifications, worker coverage, incident count and recent safety/regulatory notices before it commits any dangerous work. The design doc promises exactly this from `get_safety_status` (`lat.md/environmental-systems.md#Worker safety`, `lat.md/tool-catalog.md#Observation and memory`).

## What works now

- **`get_safety_status` is exposed, reachable and functional.** Registered at `src/farmbench/tools/registry/observe.ts:1149-1179` with `phase: '*'`. Seed-1 probe on a fresh run returned `{"hazards":0,"requiredCertifications":["sprayer_applicator","cdl","equipment_training","wps_handler"],"workers":[],"recentNotices":[]}`.
- **Worker coverage is reported.** The tool filters each worker's `certifications` against `SAFETY_CERTIFICATIONS` (`src/farmbench/engine/safety.ts:55-60`); after hiring W-1 with two certs the probe showed `workers:[{"id":"W-1","role":"operator","certifications":["sprayer_applicator","equipment_training"]}]`.
- **Incidents and notices surface.** A denied bin entry produced `hazards:1` plus a `SAFETY_INCIDENT` notice in `recentNotices` (probe in `stage-5-bin-entry.md`). `recordSafetyIncident` bumps `state.safety.incidents` and files a notice (`src/farmbench/engine/safety.ts:155-178`).
- **Owner capacity/injury is a separate, working read.** `get_owner_status` publishes condition, cause, capacity multiplier and `blockedCapabilities` through `ownerStatusPayload` (`src/farmbench/engine/wellbeing-system.ts:433-474`; tool at `src/farmbench/tools/registry/observe.ts:1184-1198`).
- **Filing/PPE status is a second working read.** `get_labour_compliance_status` returns `LABOUR_FILING_REQUIREMENTS`, filings, PPE stock and the live `ppeHazardFactor` (`src/farmbench/tools/registry/compliance.ts:767-783`).

## What is broken or missing now

- **Safety is absent from the proactive observation.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) has no safety/heat/strain/PPE alert or field; the only alerts are generic enterprise/cash/order ones (`:858-910`). An agent that only reads the daily brief will not be told that PPE is missing, that a crew is uncertified, or that a filing is approaching. This is finding **WSP-3**.
- **PPE stock is not in `get_safety_status`.** Certification coverage and incidents are there, but PPE stock/hazard factor live only in `get_labour_compliance_status` — two separate tools must be called to form a complete safety picture (`src/farmbench/tools/registry/observe.ts:1155-1178` vs `src/farmbench/tools/registry/compliance.ts:767-783`). **WSP-3.**
- **Employment filing deadlines are absent from `namedDeadlines`.** `namedDeadlines` includes compliance filings, certifications, leases and insurance (`src/farmbench/engine/observe.ts:1608-1764`) but not `LABOUR_FILING_REQUIREMENTS` (`src/farmbench/engine/labour-compliance.ts:38-53`). The status tool returns static `dueDay` values with no `daysUntil`, so the agent must compute urgency itself. **WSP-3.**
- **`hazards` is a count, not a rate.** `get_safety_status` sets `hazards: state.safety?.incidents ?? 0` (`src/farmbench/tools/registry/observe.ts:1159`), which reads like a hazard rate next to the engine's `safetyIncidentRate`/`heatInjuryFactor`. **WSP-6.**
- **No exposure-read tool.** `get_owner_exposure` is not registered (probe: `TOOL get_owner_exposure false`); recorded hazardous-owner events (`src/farmbench/engine/owner-exposure.ts`) cannot be listed before an injury lands, though the injury's cause is published afterwards. **WSP-3.**

## Exact fixes

- Add `ppeHazardFactor`, a `heatExposure`/`strainExposure` summary and `filingDaysUntil` to `get_safety_status` data (`src/farmbench/tools/registry/observe.ts:1155-1178`), or add a safety section to `buildObservation` alerts (`src/farmbench/engine/observe.ts:858-910`) with enabling tools `buy_ppe`, `manage_workforce`/`hire_worker` and `file_labour_compliance`.
- Push `LABOUR_FILING_REQUIREMENTS` entries into `namedDeadlines` with `enablingTool: 'file_labour_compliance'` (`src/farmbench/engine/observe.ts:1608-1764`), mirroring the `COMPLIANCE_FILING_REQUIREMENTS` loop at `:1749-1764`.
- Rename `get_safety_status.hazards` to `incidentCount` (keep `hazards` as a deprecated alias for one release) at `src/farmbench/tools/registry/observe.ts:1159`.
- Register a read-only `get_owner_exposure` tool over `state.extendedSystems.ownerExposure.events` so the agent can see today's guarded/unguarded actions before the Night roll consumes them.

**Stage verdict:** exposed, reachable, functional for the three documented reads, but observability is fragmented and non-proactive. See WSP-3 and WSP-6.

# Stage 3 — Readiness in observation

**Claim under test:** `Observation` carries the due chore, the due day and any blocked capability.

**Source-verified.** `src/farmbench/engine/observe.ts#Observation.readiness` (lines 2115–2119) is `{crew: CrewReadinessObservation[], herdCare: HerdCareObservation[]}`. `HerdCareObservation` (lines 1154–1167) has `herdId`, `due: readonly string[]`, `neglected`, `withdrawalTicks`, optional `disease`, `housingHeadroom`, `beddingAgeDays`. There is **no `dueDay`, no `enablingTool`, no `blockedCapabilities`, no `alternatives`** field. `CrewReadinessObservation` (lines 1005–1092) is richer — `standingDuties[] {id, task, intervalDays}`, `overdueDutyIds`, `dutyStatus`, `blockedHauls[].enablingTool` — but also has no per-duty due day.

`src/farmbench/engine/observe.ts#buildObservation` injects the view at lines 2588–2596 by mapping `context.crewReadiness` and copying `context.herdCare` unchanged. `buildObservationContext` (`src/farmbench/engine/observe-views.ts` lines 2440–2662) is the live producer.

By contrast, the `owner` view *does* publish `blockedCapabilities` and `alternatives` (`observe.ts` lines 2130–2139), and `AlertObservation` (lines 1211–1244) has `requires`/`enablingTool`. So the readiness slice is the outlier: the machinery exists elsewhere in the same observation but is not wired into readiness.

**Runtime-probed.** `--seed 1`, day 1: `readiness.herdCare[0].due` was reason strings only; no due-day or tool key existed in the object.

**Verdict:** FAIL for the narrow lens — readiness names *why* a herd is due, never *when* or *with what*. Finding F1/F2.

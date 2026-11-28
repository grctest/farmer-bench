# Stage 7 — Action after early wake

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — real tools resolve wake-worthy alerts..

## What works
- After an early wake, the agent can act on the triggering alert through registered tools: zone alerts carry `enablingTool: scout_field` (`zone-observability.ts#zoneAlertGuidance`), withdrawal alerts name treatment/sale gating tools.
- The wake outcome is merged into the tool envelope with `wakeReason` and a full day_log/snapshot trail for skipped days (`phase-advance.ts` 270–274).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/zone-observability.ts#zoneAlertGuidance` (515–521), `runner/phase-advance.ts#advanceSleepDays`.
- runtime-probed: stressed zone alert carried `enablingTool: scout_field`.

## Stage verdict
PASS — real tools resolve wake-worthy alerts.

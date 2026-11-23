# Stage 3 — Readiness in observation

## Question

Does the `Observation` carry the due chore, the due day, and any blocked capability/enabling tool, as the design docs imply?

## Intended contract (docs)

`lat.md/tools.md#Observations` promises per-herd care-due reasons sufficient for daily chores; `lat.md/community-welfare.md#Owner work capacity` says `buildObservation` adds an owner view with blocked capabilities and delegation alternatives. The suspected seam is that herd readiness omits care due days and blocked-capability alternatives.

## What works

- `Observation.readiness` is present and populated with `crew` and `herdCare` arrays (`observe.ts:546-550,1282`). The `herdCare` filter (`observe.ts:813-822`) includes herds with care reasons, low health, empty reserves, disease or treatments; it also carries `withdrawalTicks`, `disease`, and `housingHeadroom` (`:838-855`), which are actionable for health/housing decisions.
- The `owner` view does carry `blockedCapabilities` and `alternatives` when an injury seam exists (`observe.ts:1291-1319`), so the blocked-capability contract is implemented — just not in `readiness`.

## What is broken or missing for an AI agent

Seed-1 due-day probe shows the exact field set an agent receives for a needy herd at day 17:

| Field | Value | Names chore? | Names due day? | Names tool? |
|---|---|---|---|---|
| `herdId` | `H-001` | – | – | – |
| `due` | `[feed, water, inspection, feed_reserve_empty, water_reserve_empty]` | yes (reason strings) | no | no |
| `neglected` | `true` | no | no | no |
| `withdrawalTicks` | `0` | no | no | no |
| `housingHeadroom` | `null` | no | no | no |

- Probe flags: `readiness_has_due_day_field: false`, `readiness_has_tool_field: false`. The `HerdCareObservation` type (`observe.ts:258-270`) has no such fields — this is by construction, not data loss at runtime.
- The `due` strings are *reason codes*, not a chore+day+tool triple: `inspection`, `feed_reserve_empty`, `water_reserve_empty` are not care tasks (Stage 6) and carry no day number or enabling tool.
- No blocked-capability alternative is present in `herdCare` (`readiness_has_alternatives: false`, Stage 4).

## Fix

1. Extend `HerdCareObservation` with `dueDay` (per-reason day count), `chore` (canonical `CareTask`), `tool`/`args` (e.g. `husbandry_task`, `{task:'inspect', herdId}`) and `alternatives`, populated in `buildObservation:823-855` from `careStatus` + `careDutyCoverage()`.
2. Keep `owner.alternatives` as-is but mirror a compact `blockedCapabilities`/`alternatives` into `readiness.herdCare` when livestock handling is blocked.

## Evidence citations

`src/farmbench/engine/observe.ts#HerdCareObservation:258-270`, `#buildObservation:813-855,1282`, `#owner view:1291-1319`; seed-1 probes `probe-due-day.ts` (`readiness_herdCare`, `readiness_keys`, `days_present_in_engine_and_herd_status_but_absent_from_readiness`) and `probe.ts` (`readiness_has_due_day_field`, `readiness_has_tool_field`); `lat.md/tools.md#Observations`, `lat.md/community-welfare.md#Owner work capacity`.

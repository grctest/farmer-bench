# Stage 9: Observation and alerts — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `scout_field` publishes profileId, pressure, economics and enabling hint | `src/farmbench/tools/registry/field-work.ts:403-603` | source-verified | PF6 |
| `pestObservationAlerts` wired but excludes provisional | `src/farmbench/engine/pests.ts:352-404; observe-views.ts:2903` | source-verified | PF6 |
| `buildObservation` is the main observation surface | `src/farmbench/engine/observe.ts#buildObservation; observe-views.ts#buildObservationContext:2353` | source-verified | — |

## Complete trace

- **Public tool:** `scout_field`, `get_observation`.
- **Handler:** field-work.ts:541 publishes `profileId`; alerts from pests.ts:352 and observe-views.ts:2903.
- **Disclosure:** Pressure, economic threshold and `enablingTool:'spray_field'` present; stage window absent (PF6).
- **Ledger / NAV:** Scouting charges `scoutingCostCents` + owner hours; alerts are free.

## Findings raised in this stage

- PF6
- PF5

## Regression proposals

- **Positive:** An above-threshold in-stage read produces an alert naming the correct profile, stage window and enabling tool.
- **Negative:** An out-of-stage or provisional-profile read produces no alert; assert the absence is explained to the agent (current gap).

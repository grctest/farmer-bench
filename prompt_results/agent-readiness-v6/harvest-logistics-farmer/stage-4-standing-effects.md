# Stage 4 — Standing effects

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `community.ts#get_reputation/#get_community` | one entry each, `*` | source-verified |
| Reachable | `hire_contractor`/`cancel_contractor_booking` state-derived | source-verified |
| Executed | `reputation.ts#adjustReputation`; `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | live for contractor path | source-verified |
| Effective | price/terms from standing on `hire_contractor` | source-verified |
| Observable | standing read | visible | source-verified |
| Settled | no duplicate charge | source-verified |
| Repeatable | future capacity recomputed | source-verified |

## Complete trace

`hire_contractor` and cancellation feed contractor reputation, price/terms and future capacity. `manage_harvest action=crew` posts a fixed cost only and does not touch standing; that advertised standing feedback has no live caller for the crew-record path. No new finding beyond the advisory residual noted in V33-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.

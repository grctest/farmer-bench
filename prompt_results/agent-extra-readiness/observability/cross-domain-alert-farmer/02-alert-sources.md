# Stage 2 - Alert sources

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

The merged list draws from the alert helpers of each subsystem, all in `src/farmbench/engine/`:

- `observe-views.ts#buildObservationTail` -> `allAlerts` (from `buildAlerts` in observe-alerts.ts) aggregates the core feeds: environmental readiness, weed management, pest, wildlife, soil amendment, perennial, poultry, manure, sprayer, power/automation, emergency incidents, verification/chain audit, transplant, market rhythm and more;
- `cashFlowAlerts` (finance);
- `domainObservationAlerts(state, seed)` (observe-alerts.ts) for the late/optional domains;
- `copperRiskAlerts(state)` (livestock nutrition);
- zone alerts separately via `zoneBriefingAlerts` (realism/zone-observation.ts:36-52) which feeds the domain tail;
- market-rhythm, emergency, and infrastructure notices are also surfaced as notices/deadlines where they are records rather than alerts.

Each helper is a pure reader over persisted state (`lat.md/engine-support.md#Zones and spatial readers`, `lat.md/environmental-systems.md#Predation and wildlife environment reads`), and most name an enabling tool.

## What is broken or missing

- Feeds are heterogeneous row shapes that are normalized only at the merge (message/severity/requires/enablingTool), so a feed that forgets `severity` defaults to the lowest priority (observe-alerts.ts:4683-4685).
- There is no registry of alert feeds: adding a new `*Alerts` helper requires manually adding it to the fan-in, and nothing asserts coverage.

## Fix

- Collect feeds in a declarative registry (source id -> helper) so the fan-in cannot silently omit a new domain, and require `severity` in `AlertObservation`.

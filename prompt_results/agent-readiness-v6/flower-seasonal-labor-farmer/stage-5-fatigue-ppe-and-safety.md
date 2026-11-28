# Stage 5 — Fatigue, PPE and safety — flower seasonal-labor farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `rest_worker`, `buy_ppe`, `complete_safety_inspection` | `tools/registry/labor.ts#laborToolEntries`, `engine/safety.ts#evaluateWorkSafety` | single registrations | source-verified |
| Effective | hazard / PPE | `engine/safety.ts#safetyHazardRate`, `engine/labour-compliance.ts#ppeStatus`, `#ppeHazardFactor` | fatigue/PPE affect hazard rate | source-verified |
| Effective | owner exposure | `engine/owner-exposure.ts#ownerExposureHazard` | generic owner hazard live | source-verified |

## Trace

- **Exposed / reachable:** rest, PPE purchase and safety inspection tools are available.
- **Executed / effective:** fatigue/rest and PPE stock change hazard and thus cost/availability.
- **Settled / repeatable:** no runtime replay; no flower-cut-specific incident basis.

## Gaps

- No flower-cut-specific fatigue cost per stem/bunch (shared with SL-04).

## Verdict rationale

Fatigue/PPE/safety mechanics are live and consequential; qualified as source-only.

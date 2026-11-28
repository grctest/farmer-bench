# Stage 4 — Hand cutting — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `harvest_field` | `engine/crop-completion.ts#applyFlowerHarvestCompletion` | flower cut settlement live | source-verified |
| Executed | hand capacity | `engine/labor-system.ts#createLaborSystem`, `#dailyLaborCycle` | generic owner-hour/capacity system; no per-cut charge (MI-04) | source-verified |
| Effective | skill/fatigue | `engine/workforce.ts#workerSkillFactor`, `crop-completion.ts:1363` | skill/fatigue change lot value but post no labour cost | source-verified |
| Effective | unique lots | `crop-completion.ts:1367` `L-${order.id}` | one distinct lot per cut | source-verified |
| Observable | exposure | `engine/owner-exposure.ts#ownerExposureHazard` | generic owner hazard; no flower-cut binding | source-verified |

## Trace

- **Exposed / reachable:** cut work orders bind resources via the scheduler.
- **Executed / effective:** each cut mints a unique lot and is re-gated by the cut window.
- **Settled:** no per-cut labour ledger line; saved input spend and hand-cut cost are not reconciled (MI-04).
- **Repeatable:** cuts reuse the same function; no runtime replay.

## Gaps

- MI-04 (Medium): add a per-cut cost basis.

## Verdict rationale

Hand cutting technically works; the missing per-cut cost basis prevents the min/max cost claim from being verified.

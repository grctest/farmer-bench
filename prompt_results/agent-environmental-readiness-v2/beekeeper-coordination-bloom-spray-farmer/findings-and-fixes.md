# Findings and fixes — beekeeper-coordination-bloom-spray farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F36-02 | MEDIUM | Hive adjacency is a placement/siteKind label, not measured geometry | `source-verified` | `engine/bees.ts:998-1031`; `engine/apiary-quality.ts:675-725` |
| F36-03 | MEDIUM | Bee-hazard yield factor is a boolean, not a colony dose | `runtime-probed` + `source-verified` | `engine/crop-quality.ts:1709-1715`; `engine/crop-completion-harvest.ts:965-981` |
| F36-04 | LOW | Notice prerequisite undiscoverable without registered sprayer | `source-verified` | `engine/sprayer-hygiene.ts:520-528` |
| F36-05 | LOW | Field-level notice protects all hives equally | `source-verified` | `engine/sprayer-hygiene.ts:591-606`; `engine/bees.ts:995-997,1501-1521` |

### F36-02 — MEDIUM — adjacency label, not geometry

Drift roll runs only when `placement === 'spray_adjacent'` or `siting.code === 'SITING_SPRAYER_ROUTE'` (`bees.ts:1026-1028`), even though `driftDepositionFactor` geometry is computed at `:1004-1015` and the siting code comes from a seam label. A `near_bloom` hive physically beside a sprayed blooming field takes no roll. **Fix:** derive `driftExposureFactor` from `driftDepositionFactor` for all placements and gate the roll on it.

### F36-03 — MEDIUM — boolean bee-hazard factor

`beeHazardYieldFactor({sprayedAtBloom, coloniesForaging})` returns a flat 0.88; probe `1 colony` = `100 colonies` = 0.88. Live colony state is passed, but only as a boolean. **Fix:** pass `effectiveHives` (count/health-weighted) and interpolate the factor by dose.

### F36-04 — LOW — notice prerequisite

`notifyPollinators` returns `NOT_FOUND` with no enabling hint when the sprayer hygiene seam is absent. **Fix:** emit `enablingTool: 'manage_sprayer action=register'` or auto-register.

### F36-05 — LOW — over-broad notice protection

`pollinatorNoticeActive` keys by `fieldId`; every hive targeting the field gets full protection. **Fix:** grade protection by the same drift-exposure geometry.

## Previously reported, now fixed (no longer reproducing)

- **No profitable coordination season** — `lotLens('beekeeper-coordination-bloom-spray-farmer', …, 'coordinated','sprayed')` at `lifecycle-drivers-environmental.ts:883`. `committed-artifact`.
- **Notice-only no-op** — `notifyPollinators` persists a notice (`sprayer-hygiene.ts:520-551`); `pollinatorNoticeActive` suppresses drift health loss, fallout standing hit and 25% fee dock (`bees.ts:995-997,1026-1056,1501-1521,1672-1686`). Probe: uncoordinated `{12,0.25}` vs coordinated `{0,0}`. `source-verified` + `runtime-probed`.
- **Placeholder colonies in hazard factor** — live `state.apiary` entries are passed at `crop-completion-harvest.ts:972-981` (boolean refinement retained as F36-03). `source-verified`.

## Working mechanics

`pollinatorAllowed`/`driftOffTarget` enforced (`application-constraints.ts:269-291,440-445`); `spray_adjacent` health/nectar/value damage live (`bees.ts:1024-1056,1112-1128,1343-1349`); `beekeeperFallout` docks standing and fee (`apiary-quality.ts:913-930`; `bees.ts:1672-1686`); complaints to beekeeper neighbour live.

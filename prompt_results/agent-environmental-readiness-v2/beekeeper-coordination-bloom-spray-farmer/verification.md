# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, including fixed-seed (`1`) engine and dispatcher probes. No live model provider, no persisted session.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/application-constraints.ts#pollinatorAllowed` | yes | yes | yes | 5 |
| `src/farmbench/engine/application-constraints.ts#driftOffTarget` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` | yes | yes | yes | 4 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` | yes | yes | yes | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 |
| `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` | yes | yes | yes | 20 |
| `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` | yes | yes | yes | 4 |

## Source files cited

- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/sprayer-hygiene.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/sprayer-hygiene.ts` — present
- `src/farmbench/tools/livestock/bees.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/compliance-trade.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `README.md` | yes |

## Runtime probes (seed `1`)

1. **Orientation via dispatcher** (`createRun({seed:'1'})` → `createSession` → `invokeTool`):
   - `get_observation` returns `apiary[]` blocks with `driftGeometry` and `forageGates`, but **`labelGateInputs` is absent**.
   - `get_apiary_quality` returns `driftExposureFactor`, `inBloom`, `forageIndex`; no notice or wind.
   - `get_bee_treatment_guard {}` → `NOT_FOUND` with `enablingTool: 'manage_bees action:establish'`; with a colony → `OK`.
   - `get_bee_spray_status` → `NOT_FOUND`/`UNKNOWN_TOOL` (exists in fallback JSON but not registered).
   - `assess_hive_siting {}` → `OK`; `{siteKind:'spray_adjacent'}` → `VALIDATION_ERROR` (`must NOT have additional properties`).
2. **Legality** (`checkApplicationLabel`, `pollinatorAllowed`, `spray_field`, `createSprayWorkOrder`):
   - `pollinatorAllowed` with bloom + foraging → `false`.
   - standard `createSprayWorkOrder` → booked with `bloom_spray:pollinator_hazard`, `POLLINATOR_ADJACENCY`, `pollinatorNoticeActive:false`.
   - strict → `LABEL_VIOLATION` with `RUP_UNCERTIFIED` + `POLLINATOR`; blank strict ticket → `INCOMPLETE_TICKET`.
3. **Colony toxicity / coordination** (`createApiarySystem`, seed `'probe-drift'`, day 101, deterministic drift probability 1):
   - uncoordinated: health `77 -> 72.906`, standing `50 -> 38`, `BEEKEEPER_FALLOUT`;
   - notice on sprayed field: health `77 -> 78`, standing `50 -> 50`, no fallout;
   - notice on sprayed field + seam on `F-002`: health `77 -> 72.906`, standing `50 -> 38`, fallout (**defect**).
4. **Honey flow**: over 4 ticks at day 130, `spray_adjacent` no-spray 0.094 kg/hive, spray no-notice 0.087 kg/hive, spray with notice 0.087 kg/hive (notice does not suppress the nectar cut).
5. **Harvest**: `harvestBeeHazardFactor` with a live colony + flowering insecticide → `{factor:0.88, beeHazardLoss:true}`; with no colonies → `{factor:1, beeHazardLoss:true}`.
6. **Full 365-day A/B** (2 colonies, `spray_adjacent`, 30 bloom-spray days 105–135):
   - no spray: day-240 honey 6.029 kg/hive, standing 50;
   - careless: 5.998/6.000 kg/hive, standing 0, 5 fallouts;
   - coordinated: 6.006/6.005 kg/hive, standing 50, 0 fallouts.

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Dead-in-`src/` anchors: 0
- lat.md references unresolved: 0
- Runtime probes run: 6 (all seed `1`)
- Known defects recorded in [findings-and-fixes.md](findings-and-fixes.md): 14 (4 High, 7 Medium, 3 Low; see file for ranking)

## Implementation verification (2026-12-30)

Re-run after implementing all 14 findings. Commands and results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/beekeeper-coordination-readiness.test.ts` | 9 pass, 0 fail (new regression suite) |
| `bun test tests/unit/engine/pollinator-notice-window.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/bees-w7-environmental.test.ts` | 47 tests, 46 pass; 1 unrelated pre-existing failure (`hive-move task shape > paid pollination without a stand plan is refused until briefed`) |
| `bun test tests/unit/entity-readiness/workers-spray-hand.test.ts tests/unit/entity-readiness/crops-soybean.test.ts tests/unit/v6-observation-schema.test.ts` | SH-06 strict POLLINATOR test passes after updating its stale `apiary:[{}]` stub; only unrelated SH-04 (`SPECIALTY_REQUIRED` vs `PPE_REQUIRED`) fails |
| `bun test tests/unit/engine/crop-operations.test.ts tests/unit/entity-readiness/workers-neighbour-farmer.test.ts tests/unit/engine/c2-wiring.test.ts tests/unit/engine/chunk-t10-ticket.test.ts tests/unit/w2-spray.test.ts` | 58 tests, 54 pass; 4 unrelated pre-existing failures (weed lodder, storm tile, planter depth, perennial lifecycle) |
| `bunx biome check <19 touched files>` | 0 errors (21 pre-existing warnings/info in untouched logic) |
| `bun run catalog` | pass (`catalog_check`, catalogHash unchanged) |
| `bun run api:check` | pass (`public API manifest matches 1111 exports`) |
| `bun run types` | default 4 GB heap OOM at 15 min (`FATAL ERROR: Ineffective mark-compacts near heap limit`); with `NODE_OPTIONS=--max-old-space-size=8192` it completes and reports the repo's pre-existing type errors; no remaining type errors in files touched by this report |
| `bun prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer/probes/probe-impl-check.seed1.ts` | pass: `getBeeSprayStatus: OK`, `assessHiveSiting: OK`, `notifyBeforeRegister: OK`, `notifyBadApiaryRaw: UNKNOWN_ID`, `sprayStopPollinator.pollinatorNoticeActive: true`, `labelGateInV6: true` |
| `bun run enabling-tools` | fails on pre-existing unrelated refusals; the only entry touching a file we edited is `registry-work-orders.ts:2107 MACHINE_NOT_DELIVERED` (pre-existing, above our edit range) |

### New probe files

- `probes/probe-impl-check.seed1.ts` — post-implementation fixed-seed probe output recorded above.

### Note on the "labelGateInputs missing" audit claim

The element is published at **`v6.labelGateInputs`** (not top-level) and was already wired in the current tree. The real defect fixed here is that its contents were static (`bloomActive: false`, `coloniesForaging: false`, `fields[0]` product only). It now derives live stand/colony state, uses the full label violation scan, and a per-field/per-product `v6.fieldLabelGates` list is published alongside it.

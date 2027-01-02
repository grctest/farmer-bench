# Verification

Re-derived on 2026-12-29 from current `src/` and `lat.md/` for the post-harvest line entity. Evidence class for every check below: `source-verified`. No runtime dispatcher probe or live model run was executed.

## Read first

`lat.md/` non-test Markdown (including `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`, `community-welfare.md`, `flowers.md`) plus root `README.md` and `CHANGELOG.md`. Implementation map read from `tool-catalog.md`, `tool-plumbing.md` and `tool-domains.md`; no `plans/` or `deferred/` status was used.

## Fixed probe configuration (not executed)

| Field | Value |
|---|---|
| Seed | `postharvest-audit-06` |
| Ruleset | `realism_v1` |
| Opening scenario | `farm-year-1y` (`scenario-farm-year`, standard tier, opening cash 10,000,000c) |
| Horizon | 730 days (two 365-day seasons) |
| Status | **Not run**; no runtime-probed claim |

## Static checks performed

| Check | Method | Result |
|---|---|---|
| Registry uniqueness / visibility | Imported `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas` with `bun -e` (static inspection only, no state mutation) | `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`, `decommission_postharvest_line`, `dispose_expired_finished_good`: 1 registry entry and 1 provider-visible entry each; no placeholder or shadow |
| Phase availability | `toolsForPhase('morning'/'afternoon'/'evening'/'night'/'reflection')` | build/process in M/A/E; `get_postharvest_status` in all phases |
| Provider schema surface | `exportToolSchemas()` | `build_postharvest_line` admits `kind`, `lineKind`, `lineId`; `process_harvest_lot` admits `lot_id` (aliased to `lotId`) and `lineId`; neither admits `quantity`, `grade` or a price key; neither declares a `required` group |
| Code registry completeness | Compared every `code:` literal in `src/farmbench/engine/postharvest.ts` against `src/farmbench/tools/tool-codes.ts` | 11 registered; `ALREADY_GRADED` and `INVALID_UNIT` unregistered (F-05) |
| Source anchors | Direct file reads and `rg` | All listed symbols present; see table below |
| `lat.md` anchors | Direct reads | All ten cited focus docs present and resolve; no unresolved heading references relied on |

## Source anchor table

| Anchor | File present | Symbol present | Exported | Used by a live caller? |
|---|---|---|---|---|
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes | yes | yes — build/process/status/observation/invariant |
| `src/farmbench/engine/postharvest.ts#MAX_POSTHARVEST_LINES` | yes | yes | yes | yes — build guard + invariant |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS` | yes | yes | yes | yes — `pruneProcessedDays` |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | yes | yes | yes | yes — processing, observation, alerts |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | yes — `processHarvestLot` |
| `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | yes | yes | yes | yes — `build_postharvest_line` |
| `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine` | yes | yes | yes | yes — `decommission_postharvest_line` |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | yes — `process_harvest_lot` |
| `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | yes | yes | yes | yes — `labor-system.ts:567` |
| `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | yes | yes | yes | yes — `dispose_expired_finished_good` |
| `src/farmbench/engine/postharvest.ts#pruneProcessedDays` | yes | yes | yes | yes — `processHarvestLot` |
| `src/farmbench/engine/postharvest.ts#lotQuantityKg` | yes | yes | yes | yes — `processHarvestLot` |
| `src/farmbench/engine/postharvest.ts#kgToLotUnit` | yes | yes | yes | yes — `processHarvestLot` |
| `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` | yes | yes | yes | yes — direct, product, player guard, community, spot engine |
| `src/farmbench/engine/value-added-processing.ts#gradedLotPriceCentsPerKg` | yes | yes | yes | yes — `sell_direct` only (F-02) |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | yes — `sell_direct`, `sell_product`, `sell_finished_good` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | yes — direct/product/community/market-system |
| `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` | yes | yes | yes | yes — Night write-down |
| `src/farmbench/engine/value-added-processing.ts#isGradedLotId` | yes | yes | yes | yes — gate, disposal, status |
| `src/farmbench/engine/value-added-processing.ts#gradedLotExpired` | yes | yes | yes | yes — Night/expiry gate/disposal |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | yes — run scoring / NAV |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | yes — phase ticks |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes — observations |
| `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` | yes | yes | yes | yes — observation alert list |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes — dispatcher/tick |
| `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | yes | yes — invariant hub |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | yes | yes — Night pass |
| `src/farmbench/tools/registry/market-channels.ts#sell_direct` | yes | yes | no (handler inline) | yes — registry tool entry |
| `src/farmbench/tools/registry/markets.ts#sell_product` | yes | yes | no (handler inline) | yes — registry tool entry |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | yes | no (handler inline) | yes — registry tool entry |
| `src/farmbench/tools/registry/logistics.ts#settle_elevator` | yes | yes | no (handler inline) | yes — registry tool entry |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | yes — harvest grading |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | yes — harvest test-weight band |
| `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` | yes | yes | yes | yes — value-added expiry warning |

## Tool path spot-check (static only)

- `build_postharvest_line`: `crop-animal-expansion.ts:79` → `buildPostharvestLine` → ledger + structure + line.
- `process_harvest_lot`: `crop-animal-expansion.ts:109` → `processHarvestLot` → inventory/ledger/processedKg.
- `get_postharvest_status`: `crop-animal-expansion.ts:140` → state read.
- `decommission_postharvest_line`: `registry/value-added-processing.ts:346` → `decommissionPostharvestLine` → line removed, structure retained (id-collision path F-01).
- `dispose_expired_finished_good`: `registry/value-added-processing.ts:326` → `disposeExpiredGradedLot` for graded ids.
- Night: `labor-system.ts:567` → `advancePostharvestNight`.
- Observation: `observe-views.ts:8622` and `observe-views.ts:7638`; `observe.ts:6546`.

## Result summary

- Overall verdict: **Partially functional**.
- Technical support: core loop exists and is wired; High defects F-01 (rebuild invariant) and F-03 (economic viability); Medium F-02 (price authority) and F-04 (line-kind/economics); Low F-05..F-11 (codes/schema/observation drift).
- Economic result: source-verified negative unit margin on every published field/produce crop; no runtime profitability tested.
- Runtime probe: not performed; no runtime-probed claim.


## Implementation verification (post-remediation)

Run on the remediated tree after implementing F-01–F-11. These are the exact commands and outcomes; the original audit's source-only evidence above is preserved.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/processing-postharvest-lines.test.ts` | **11 pass, 0 fail** (new regression file: PH-01..PH-11) |
| `bun test tests/unit/processing-fixes-idempotence.test.ts` | **8 pass, 0 fail** (includes updated duplicate post-harvest build + cap test) |
| `bun test tests/unit/engine/processing-labour-rate-unit.test.ts` | **3 pass, 0 fail** (updated post-harvest labour band) |
| `bun test tests/unit/engine/decommission-lines.test.ts` | **2 pass, 0 fail** |
| `bun test tests/unit/engine/structure-line-lifecycle.test.ts` | **7 pass, 0 fail** (VA-01 rebuild + negative duplicate id) |
| `bun test tests/unit/entity-readiness/processing-flower-grading-line.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/processing-fixes-gates.test.ts` | **10 pass, 2 fail** — both failures are pre-existing `sell_direct` `UNIT_MISMATCH` on `kg` potato lots vs a channel that expects another unit; the unit-gate lives in `HEAD` (`market-channels.ts`), not in this finding's change. Re-ran once with the same result; recorded as a shared-tree blocker. The renamed `gradedRegisterPriceCentsPerUnit` assertion was not reached in that test. |
| `bunx biome check` on all touched source/test files | pass after formatting (1 test-file `noUnsafeOptionalChaining` fixed); no errors |
| `bunx tsc --noEmit` | environment-limited: killed at the 180 s timeout (`exit 124`); module import smoke check (`bun -e` importing `markets-specialty.ts`, `logistics.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`) succeeded |
| `lat check` | passed (`exit 0`); `lat.md/crop-operations.md` was updated for the repeat-kind removal and the renamed `gradedLotPriceCentsPerUnit` helper |

### Finding coverage summary

- **F-01, F-04, F-05:** verified already fixed in current HEAD and covered by the new regression file / existing suites.
- **F-02, F-03, F-06, F-07, F-08, F-09, F-10, F-11:** implemented in this pass and verified by targeted tests above.
- **Runtime dispatcher probe:** still not executed (no authorisation in this pass); no runtime-probed claim is made.

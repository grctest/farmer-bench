# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree, for `prompts/plan-prompt/processing-02-butter-line.md`. No runtime probe was
run. Evidence classes: `source-verified` for everything below; no
`runtime-probed` claim is made. No committed artifact was used as proof of current
behaviour.

## Method

1. Read the required design docs (`lat.md/crop-operations.md`,
   `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`,
   `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
   `tool-plumbing.md`, `tools.md`, plus root `README.md` / `CHANGELOG.md`).
2. Traced the public surface from `TOOL_REGISTRY` /
   `valueAddedToolEntries` → `providerVisibleTools` / `exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs` → `invokeTool` → engine mutation
   (`buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`,
   `disposeExpiredFinishedGood`) → Night caller (`labor-system.ts`) → observation
   (`buildObservation`, `valueAddedObservation`, `valueAddedAlerts`) → ledger/NAV
   (`computeNav`, `postLedgerEntry`) → invariants (`assertValueAddedState`).
3. Checked both success and refusal paths, schema parity (fallback arg keys
   `build_processing_line`, `process_value_added_batch`, `get_value_added_status`,
   `dispose_expired_finished_good`) and duplicate registrations.
4. Re-derived the butter economics arithmetically from the published constants
   (stage 9). This proves the published parameters are loss-making; it does not
   prove any dispatcher path succeeds.

## Fixed-seed probe

| Item | Value |
|---|---|
| Probe executed | **No** — no explicit operator authorization supplied |
| Proposed seed | `farmbench-seed-butter-001` |
| Ruleset | `realism_v1` |
| Opening scenario | `reference` / standard (10,000,000¢ cash) |
| Horizon | 365 days (yearIndex 0→1, 1,460 ticks) |

Runtime behaviour for this pass is **not re-probed**. Every outcome statement is
source-verified or source-derived arithmetic.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | yes | 16 |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | 12 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | 12 |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes | yes | 13 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (contains `sell_direct`) | yes | yes | yes | — (tool entry) |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (contains `sell_product`) | yes | yes | yes | — (tool entry) |

`sell_direct` and `sell_product` are tool entries inside the exported
`marketChannelsToolEntries` / `marketsToolEntries` arrays, not standalone exported
functions. They are reachable through `TOOL_REGISTRY` and the schema exporter.

## Source files cited

- `src/farmbench/engine/value-added-processing.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/direct-channels.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry/value-added-processing.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md` — Value-added processing | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/community-welfare.md` | yes |

## Summary

- Anchors checked: 14
- Missing anchors: 0
- Zero-caller anchors: 0 (every named symbol has a live caller/)
- lat.md references unresolved: 0
- Runtime probes: 0
- Findings: 1 High (H-01), 5 Medium (M-01..M-05), 6 Low (L-01..L-06)
- Overall verdict: **Partially functional** (source-verified only)

## Implementation verification (2026-01-02)

Targeted commands run against the shared working tree after implementing the
findings. No full-suite or long-running probes were run.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/processing-butter-line.test.ts` | pass — 11 tests, 0 fail (H-01, M-01, M-02, M-03, M-05, L-01, L-02, L-03, L-04, L-06) |
| `bun test tests/unit/engine/value-added-processing.test.ts` | pass — all tests incl. the per-line margin and 365-day payback assertions |
| `bun test tests/unit/processing-fixes-idempotence.test.ts` | pass — 8 tests |
| `bun test tests/unit/agent-sales-readiness-v2-value-added.test.ts` | pass — 6 tests (M-02, M-04, L-05) |
| `bun test tests/unit/engine/dairy-consequences.test.ts` | pass (M-03 feed preservation) |
| `bun test tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` | pass — 24 tests |
| `bunx biome check` on the 10 touched files (re-flowed with `biome format --write`) | 3 pre-existing files/errors remain (no errors in the new test); formatting fixed in 4 files |
| `bun test tests/unit/processing-fixes-gates.test.ts` | 10 pass, 2 fail — unrelated `UNIT_MISMATCH` from concurrent `market-channels.ts` edits |
| `bun test tests/unit/tools/wave-a-schema-fallbacks.test.ts` | 1 pass, 3 fail — unrelated concurrent schema-registry edits |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts` | 5 pass, 1 fail — unrelated `perennial` ranking; `value_added_line` fixture passes |

### Changed source anchors

- `src/farmbench/engine/value-added-processing.ts`: `MAX_PROCESSING_BATCHES`,
  `ProcessingBatchState` (`idempotencyKey`, `processingCostCents`,
  `outputValueCents`), `MILK_GRADE_MULTIPLIERS`, `processValueAddedBatch`.
- `src/farmbench/tools/registry/value-added-processing.ts`:
  `process_value_added_batch` forwards `idempotencyKey`;
  `get_value_added_status` filters `lineId`/`batchId` and publishes
  `capacityInputKgPerDay`, `maxOutputKgPerDay` and `enablingTool`.
- `src/farmbench/engine/observe-alerts.ts#valueAddedObservation`: publishes the
  output ceiling and idle-line enabling tool.
- `src/farmbench/engine/postharvest.ts#processHarvestLot`: rejects
  dairy/livestock products.
- `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/markets-specialty.ts`:
  `EXPIRED_PRODUCT` maps through `finishedGoodSaleRefusal`.
- `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`:
  `value_added_line` requires the cheapest line's capital.
- `src/farmbench/tools/input-schema-fallbacks.ts`: exposes `idempotencyKey` /
  `idempotency_key` on `process_value_added_batch`.
- `tests/unit/entity-readiness/processing-butter-line.test.ts`: new regression
  file for the butter-line findings.


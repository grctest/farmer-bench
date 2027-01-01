# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No fixed-seed
dispatcher probe was executed; runtime behaviour is recorded as **not re-probed**.

## Fixed configuration (for any follow-up probe)

| Setting | Value |
|---|---|
| Seed | `value-added-direct-audit` |
| Ruleset | `standard` |
| Opening scenario | paired standard opening farm |
| Horizon | 365 days / 1,460 ticks |

## Evidence classes used

- `source-verified` — symbol resolution, registrations, call sites, gates, ledger/NAV reads.
- `source-derived arithmetic` — contribution margin and payback computed from engine constants
  and catalog base prices (no run executed).
- `historical` — nothing relied on for current status.
- `runtime-probed` — none.

## Method

1. Read `lat.md/crop-operations.md`, `marketing-channels.md`, `enterprise-economics.md`,
   `events-markets.md`, `compliance-trade.md`, `livestock-systems.md`, `finance.md`,
   `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`,
   `runner-scripts.md#Stress packs and scenario families`, `validity-evidence.md`,
   `error-model.md`, `validity.md`, plus `README.md` and `CHANGELOG.md`.
2. Traced `TOOL_REGISTRY` → `availableToolsForState` → `exportToolSchemas` → handler → engine
   mutation → Night/scheduler → observation → ledger/NAV → invariants for every value-added tool.
3. Verified provider schemas by importing `exportToolSchemas()` (read-only schema inspection,
   not a dispatcher probe) to confirm `lineId`/`lotId`/`kind`/`packaged`/`priceCents` surfaces.
4. Recomputed contribution margins and simple payback from the engine constants and catalog
   base prices.
5. Searched for callers of every named helper to distinguish live wiring from dead seams.

## Runtime status

- Fixed-seed dispatcher probe: **not run** (no operator authorization).
- `bun test` / full check chain: not run (per prompt instructions).
- Source-only conclusions are labelled `source-verified`; no runtime success is claimed.

## Existing symbol anchors (re-confirmed)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | yes | 16 |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | yes | yes | yes | 4 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | 9 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | 19 |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | 12 |
| `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | yes | yes | yes | 2 |
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | yes | yes | yes | 5 |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` | yes | yes | yes | 4 |
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` | yes | yes | yes | 4 |
| `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` | yes | yes | yes | 9 |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | yes | yes | yes | 12 |
| `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` | yes | yes | yes | 4 |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | yes | 18 |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | yes | 15 |
| `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage` | yes | yes | yes | 2 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/chain-audit.ts` — present
- `src/farmbench/engine/direct-channels.ts` — present
- `src/farmbench/engine/food-safety.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/specialty-contracts.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/value-added-processing.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/value-added-processing.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `lat.md/validity.md#Publication gates` | yes |

## Additional symbols traced in this audit

All resolved in current source:

- `src/farmbench/engine/value-added-processing.ts#finishedShelfLifeMultiplier`
- `src/farmbench/engine/value-added-processing.ts#effectiveShelfLifeDays`
- `src/farmbench/engine/value-added-processing.ts#rawInputProductId`
- `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg`
- `src/farmbench/engine/value-added-processing.ts#recordNightNotice`
- `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`
- `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`
- `src/farmbench/engine/value-added-processing.ts#valueAddedLineForStructure`
- `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine`
- `src/farmbench/engine/postharvest.ts#postharvestLineForStructure`
- `src/farmbench/engine/postharvest.ts#advancePostharvestNight`
- `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`
- `src/farmbench/engine/postharvest.ts#lotQuantityKg`
- `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`
- `src/farmbench/engine/observe-alerts.ts#valueAddedObservation`
- `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`
- `src/farmbench/engine/observe-alerts.ts#scheduledDeadline`
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/markets.ts#spotQuoteForLot`
- `src/farmbench/engine/market-system.ts#limitOrderFillHandling`
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
- `src/farmbench/tools/registry/structures.ts#structureInUse`
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot`
- `src/farmbench/tools/registry/markets-specialty.ts#withLotIdentity`
- `src/farmbench/engine/state/invariants.ts#assertStructures`
- `src/farmbench/engine/state/invariants-extra.ts#assertPostharvestState`

## Verification results

- Prompt-cited anchors: 31 checked, 0 missing, 0 unexported, 0 zero-caller.
- Additional traced symbols: 29 checked, 0 missing.
- `lat.md` references: 16 checked, 0 unresolved.
- Provider schema inspection (`exportToolSchemas`, read-only): confirmed
  `lineId`/`line_id`, `lotId`/`lot_id`, `kind`/`lineKind`, `packaged`, `priceCents*` surfaces for
  the value-added and post-harvest tools; source price keys are echoed or ignored as documented.
- Economic recomputation: butter margin −99.39 c/kg milk (register) and −5.34 c/kg at the
  `direct_csa` 22% maximum; cheese register +23.11 c/kg (≈8.9-year payback at cap).
- Invariant/crash path confirmed from source: VA-01 (`buildPostharvestLine` id reuse →
  duplicate structure id → `assertStructures` throw on next tick).
- Runtime: not probed.

## Summary

- Anchors checked: 31 prompt anchors + 29 additional = 60
- Missing anchors: 0
- Zero-caller anchors: 0 (value-added helpers all have live callers; `finishedShelfLifeMultiplier`
  has live callers but no reachable writer of `storageStructureId` — reported as VA-04)
- Unexported anchors: 0
- lat.md references unresolved: 0
- Findings: 1 Critical, 1 High, 4 Medium, 3 Low
- Overall verdict: **Partially functional**


---

# Implementation verification (2026-12-31)

Re-verified every finding against the current source tree before remediation,
implemented the fixes, and ran targeted tests only (no full suite or directory
sweep).

## Commands run and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` | PASS — 7 pass, 0 fail (VA-04 positive/negative, VA-05, VA-06, VA-07, VA-08, VA-09) |
| `timeout 180 bun test tests/unit/engine/value-added-processing.test.ts tests/unit/engine/structure-line-lifecycle.test.ts` | PASS — 24 pass, 0 fail (VA-01, VA-02, existing processing and lifecycle coverage) |
| `timeout 180 bun test tests/unit/agent-sales-readiness-v2-value-added.test.ts` | PASS — 6 pass, 0 fail (updated cheese register expectations) |
| `timeout 180 bun test tests/observation-alerts.test.ts tests/unit/enabling-tool-integrity.test.ts` | PASS — 27 pass, 0 fail (pending-expiry alert tool updated to `sell_product`, matching current source) |
| `timeout 180 bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 17 pass, 1 fail — the `record_isolation` test for VA-03 passes; the unrelated planted-seed-chain test fails (pre-existing, out of scope for this report) |
| `timeout 180 bunx biome check <15 touched files>` | PASS — no errors; 19 pre-existing style warnings only |
| `timeout 180 lat check` | 302 pre-existing errors across the repo (not introduced by this report; no `lat.md` changes in this pass) |

## Notes

- No fixed-seed 365-day dispatcher probe was executed; all verification is
  targeted unit-level and source-verified.
- `tests/unit/processing-fixes-gates.test.ts` has 2 pre-existing failures
  (`UNIT_MISMATCH` on graded potato `sell_direct`) unrelated to the changed files
  in this report.
- `tests/unit/engine/enh-slice-12b.test.ts` has 1 pre-existing failure (dairy
  tank temperature) unrelated to this report.
- Golden/reference artifacts were not regenerated.

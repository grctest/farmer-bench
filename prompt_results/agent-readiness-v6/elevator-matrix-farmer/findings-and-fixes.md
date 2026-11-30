# Findings and fixes — elevator matrix farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### V30-02 — Low — No public ranking tool

**Finding (source-verified).** The prompt forbids inventing `rank_haul_destinations`; the registry has no such entry. Ranking is exposed through `get_elevator_matrix` (`logistics.ts:757`) with engine basis/premium; `rankHaulDestinations` (`:435`) is internal with live callers at `:798,:950,:1444`, `storage.ts:1225`, `markets-tool-sell-spot.ts:247`. Recorded as a verified absence, not a defect.

**Fix.** Keep the documentation warning; if a public tool is added, require a single registry entry and engine-marked basis only.

**Positive regression scenario (proposed).** get_elevator_matrix returns ranked alternatives with engine basis/premium.

**Negative regression scenario (proposed).** A caller passing basisCentsPerBu to settle_elevator sees it in ignoredArgs and receives the engine-marked price.

## Resolved since the prior audit

- **V30-01 resolved** — reputation-priced settlement is live: `tools/registry/logistics.ts:1662` calls `elevator.ts#applyReputationTermsToSettlement` before dockage and cash posting; standing also reaches price via `market-sale-paths.ts#settledLotPriceCents`.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

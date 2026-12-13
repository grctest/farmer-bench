# Verification - 30 elevator settlement ticket farmer

## Verdict

**Functional with material defects** - 3 High, 9 Medium, 6 Low, 0 Critical. Every finding is source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning in this audit |
| --- | --- |
| Source-verified (chain) | A named `file.ts#symbol` plus the live-caller chain from a registered tool or tick path down to settlement. |
| Source-verified (scan) | A single-pass reference scan over `src/**/*.ts` showing zero non-definition, non-barrel references. |
| Checked-in artifact | A committed reference output read as text, not regenerated: `docs/reference/scripted-year-baseline.json`. |
| Arithmetic | Pure arithmetic over published constants (`grade-discounts.ts`, `elevator.ts`, `reputation.ts`). |

No finding is based on a dispatcher probe, a test execution or a live model provider.

## What was read

- Design docs: `README.md`; `lat.md/events-markets.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` (schema fallbacks section), `lat.md/finance.md` (settlement/integrity sections), `lat.md/crops.md` (sale sections), `lat.md/scoring.md` (NAV sections), `lat.md/invariants.md`, `lat.md/state-model.md`, `lat.md/runner-scripts.md`.
- Source: `src/farmbench/engine/elevator.ts` (full), `src/farmbench/engine/market-sale-paths.ts` (full), `src/farmbench/engine/markets.ts` (`spotQuoteForLot`, `sellSpotLot`, `sellSpot`), `src/farmbench/engine/crop-haul.ts` (full), `src/farmbench/engine/market-system.ts` (storage aging and delivery misses), `src/farmbench/engine/observe-views.ts` (sales slice), `src/farmbench/engine/observe-views-slices.ts` (dockage preview), `src/farmbench/engine/grade-discounts.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/crop-quality.ts` (`cropQualityRefusal`, `effectiveGradeForLot`), `src/farmbench/engine/specialty-contracts.ts` (malting settlement), `src/farmbench/engine/certifications.ts` (`resolveCertificationSale`), `src/farmbench/tools/registry/logistics.ts` (full), `src/farmbench/tools/registry.ts` (availability and schema narrowing), `src/farmbench/tools/input-schema-fallbacks.ts` (+ generated JSON entries), `src/farmbench/runner/dispatcher.ts` (validation/invoke), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/validity/authority-map.ts`, `src/farmbench/runner/scripted.ts` (sales paths and mechanic scenarios).
- Tests read as evidence of covered behaviour (not run): `tests/unit/contractmarket-fixes-settlement-ticket.test.ts`, `tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/unit/sales-tails-delivery.test.ts`.

The full non-test `lat.md` corpus is about 1.15 MB of Markdown; this audit read the elevator/market/settlement docs in full and grepped the remaining docs for every elevator and settlement reference rather than reading them end to end. No claim in this report depends on an unread document.

## What was deliberately not done (batch rules)

- No `bun test`, `vitest`, `npm test` or any single test file was executed.
- No dispatcher probe, no app start, no live model provider.
- No `lat check` and no full check chain. `lat search` returned no results (no embedding key configured in this environment); direct document reads were used instead.
- No source, test, catalog, configuration or `lat.md/` file was modified. The pre-existing `AGENTS.md` lat post-task checklist is superseded by this batch's rules.
- No EIO path errors occurred during this run, so no path was skipped for that reason.

## Runtime status

The 365-day, fixed-seed, end-to-end behaviour is **not re-probed**. The prompt's requested `--seed 1` dispatcher evidence could not be produced under the batch rules; [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) states the acceptance criteria a future probe must satisfy. The only fixed-seed settlement record cited is the checked-in `grade_moisture_settlement` mechanic scenario in `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, `settle_elevator OK`, cash flow 43,691 c, ledger balanced), which is a synthetic elevator lot rather than a hauled-and-settled season.

## Reproducing the findings without running the game

1. Open `src/farmbench/tools/registry/logistics.ts:1411-2147` and follow `settle_elevator` top to bottom with [stage-05-ticket-build.md](stage-05-ticket-build.md) beside it.
2. For F30-01, compare `BIN_GRADE_LADDER` (`src/farmbench/engine/elevator.ts:840-845`) with `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts:21-65`).
3. For F30-02/F30-03, compare `settledLotPriceCents` (`market-sale-paths.ts:562-709`), `applyReputationTermsToSettlement` (`elevator.ts:1312-1323`) and the `sample` override in `sellSpotLot` (`markets.ts:1031-1038`).
4. For F30-04/F30-14, run a reference scan for each helper name across `src/**/*.ts`.

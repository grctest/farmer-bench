# Verification - 34 forward HTA min-price farmer

## Verdict

**Functional with material defects** - 0 High, 5 Medium, 4 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan) | Single-pass reference scan over `src/**/*.ts`. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |
| Test source | A checked-in test read as evidence of intent, never executed. |

## What was read

- Design docs: `README.md`; `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/scoring.md`, `lat.md/crops.md` (sale sections).
- Source: `src/farmbench/engine/marketing-contracts.ts` (full), `src/farmbench/tools/registry/markets.ts` (`sign_marketing_contract`, `price_hta`), `src/farmbench/tools/registry/advanced-systems.ts` (roll/cancel), `src/farmbench/tools/registry/quotes.ts` (contract reads), `src/farmbench/engine/markets.ts` (`contractPricingType`, `sellSpotLot`, `spotQuoteForLot`), `src/farmbench/engine/market-system.ts` (settlement call), `src/farmbench/engine/market-advice.ts` (HTA/basis decisions), `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/transaction-friction.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`.
- Tests read as evidence (not run): `tests/unit/engine/markets-finance.test.ts`, `tests/unit/sales-tails-contracts.test.ts`, `tests/unit/engine/p0-contracts-integrity.test.ts`, `tests/unit/engine/markets-slot-depth.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the three focus docs and the directly relevant sections of the others, and grepped all of them for contract/fee/settlement references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The 365-day fixed-seed behaviour for the four variants is **not re-probed**. The checked-in 365-day baseline is seed 1 but has no variant scenario; the variant tests are unit-level and were not executed. One test (`p0-contracts-integrity`) expects behaviour the source does not implement (P34-05), so it must not be treated as passing evidence. [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria for a future probe.

## Reproducing the findings without running the game

1. Read `signForwardContract` (`marketing-contracts.ts:411-719`) and `settleDueForwardContracts` (`:831-1498`) top to bottom.
2. Compare the fee menu (`:57-90`) with every ledger post on the HTA/basis paths (`:592-599`, `:725-828`).
3. Follow the moisture loop (`:1188-1206`) into the excuse arithmetic (`:1299-1310`).
4. Trace the shortfall payable (`:1328-1372`) and the scheduled lien (`:1408-1423`) to consumers.
5. Read `sellSpotLot`'s sample override (`markets.ts:1031-1038`).

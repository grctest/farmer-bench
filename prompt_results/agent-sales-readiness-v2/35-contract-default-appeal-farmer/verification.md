# Verification - 35 contract default appeal farmer

## Verdict

**Not reachable end-to-end without injected state** - 1 High, 4 Medium, 2 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan) | Single-pass reference scan over `src/**/*.ts`. |
| Test source | A checked-in test read as evidence of intent, never executed. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |

## What was read

- Design docs: `README.md`; `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/engine/marketing-contracts.ts` (full), `src/farmbench/tools/registry/market-channels.ts` (`appeal_contract_default`, `get_market_standing`), `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/markets.ts` (`sellSpotLot`), `src/farmbench/engine/market-system.ts` (settlement call and delivery misses), `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/quotes.ts` (`get_contract_terms`, `get_contract_settlement`), `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`.
- Tests read as evidence (not run): `tests/unit/engine/p0-contracts-integrity.test.ts`, `tests/unit/engine/markets-lien-buyer-default.test.ts`, `tests/unit/engine/markets-finance.test.ts`, `tests/unit/sales-tails-contracts.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the focus docs and directly relevant sections of the others and grepped all of them for default/appeal/standing references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The default-and-appeal loop is **not re-probed** and, per Q35-01, cannot occur in a real run without a marker no production code writes. The unit tests that exercise it inject the marker and were not executed. [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria for a future probe.

## Reproducing the findings without running the game

1. Scan `src/**/*.ts` for `buyer_default` writes: only readers, the clear helper and the key builder exist (Q35-01).
2. Read the due-payment branch (`marketing-contracts.ts:840-1021`) and `settleDueCollections` (`:323-371`).
3. Read `appeal_contract_default` (`market-channels.ts:263-436`), especially the hardcoded `granted` and the fee.
4. Read `buyerStandingBlock` (`buyer-standing.ts:130-176`) and `restoreDefaultReputation` (`marketing-contracts.ts:195-225`).

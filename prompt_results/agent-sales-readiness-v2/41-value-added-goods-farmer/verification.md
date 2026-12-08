# Verification — value-added goods farmer

## Fixed evidence setup

- Seed: 42 (brief default; the prompt persona suggests `--seed 1` for probes)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no probe authorized; no harness run)

## What was verified (source-verified)

| Claim | Query / read | Result |
|---|---|---|
| `PROCESSING_LINES` is loaded by real handlers | read engine/value-added-processing.ts:55-196, :547, :629 | Yes |
| `finishedGoodPriceCentsPerKg` has live callers | rg-style search over `src/farmbench` for the symbol | 3 callers: tools/registry/markets.ts:159, market-channels.ts:461, value-added-processing.ts:172 |
| `sellFinishedGoodLot` is exposed | read tools/registry/markets.ts:145-251, :838-886 | Module-local helper called by `sell_product` |
| Sale posts cash | read engine/markets.ts:851-909; markets.ts:215-231 | Yes, `sellSpotLot` posts through the ledger |
| Caller price is rejected | read markets.ts:131-138, :868-873 | Ignored and echoed |
| `EXPIRED_PRODUCT` blocks | read engine/value-added-processing.ts:434-469; markets.ts:203-214; market-channels.ts:809-827 | Both outlets enforce the same gate |
| Night writes down spoilage | read engine/value-added-processing.ts:925-999; engine/labor-system.ts:500 | Yes, once per batch |
| Availability predicate | read tools/registry.ts:751-770 | `sell_product` unlocks via value-added inventory/lines/batches |

## What could not be verified

- Actual dispatcher acceptance and the cash/inventory delta of an in-date vs expired sale (stage 7) — no probe authorized.
- 365-day terminal economic outcome (stage 8) — no probe authorized.
- Realised profit margin per line — requires a run.

## Evidence-class summary

- source-verified: all wiring claims and all four findings.
- committed-artifact: design intent from [[lat.md/crop-operations]], [[lat.md/marketing-channels]], [[lat.md/compliance-trade]].
- runtime-probed: none.
- historical: none relied upon.

## Commands/queries used

Read-only file reads and content searches over `src/farmbench` and `lat.md`. No bash, no test runner, no model provider, no lat CLI (per brief). Symbol searches were scoped to `src/farmbench` with `*.ts` include filters.

## Enhancement pass

Re-verified against current source on 2026-12-08; runtime not re-probed.

| Claim | Query / read | Result |
|---|---|---|
| `finishedGoodPriceCentsPerKg` callers | content search for the symbol under `src/farmbench` | Four call sites / three files: markets.ts:159, :853; market-channels.ts:461; value-added-processing.ts:172 |
| Pending-expiry `deadlineDay` | read observe-alerts.ts:1961-2026 | `deadlineDay` still day-of-year arithmetic (:2016), `daysToExpiry` absolute (:1973) |
| Finished-good sale gate coverage | content search `finishedGoodSaleGate`, `EXPIRED_PRODUCT` | Five gate callers (markets.ts:203, market-channels.ts:810, markets-specialty.ts:967, community.ts:451, market-system.ts:1476) |
| `sell_direct` finished-good settlement | read market-channels.ts:1052-1161; engine/markets.ts:782-949 | No processed_* market quote exists in a normal run -> `spotQuoteForLot` refuses -> `INVALID_SALE` (F41-3) |
| Test scaffolding for the direct outlet | read tests/unit/tools/wave-a-value-added.test.ts:60-68, :165-172 | Test injects `processed_cheese` price; direct outlet pays book value, not register |
| `sell_product` lot choice | read markets.ts:145-251, :838-886 | First matching lot in append order; no `lotId`; `sell_direct` does accept `lotId` (market-channels.ts:538-573) |
| Rejection disclosures | read markets.ts:166-169, :203-214, :865-867 | `enablingTool` dropped on standing, contract-review and gate rejections |

Grep/read queries used: `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `EXPIRED_PRODUCT`, `processed_`, `pricesCents`, `marketBasePrices`, `deadlineDay`, `consumeInventoryQuantity`.

Evidence-class summary for this pass: source-verified for all corrected/new claims; committed-artifact for the test that injects the processed market price; runtime-probed none (no probe authorized).

What could not be re-verified: the realised cash delta of a direct finished-good sale (would require a dispatcher probe) and the 365-day terminal outcome.

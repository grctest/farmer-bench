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

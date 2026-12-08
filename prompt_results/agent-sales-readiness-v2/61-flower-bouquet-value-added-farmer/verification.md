# Verification - 61 flower-bouquet-value-added-farmer

## Fixed evidence setup

- Seed: 42 (the prompt suggests `--seed 1`; no run was made, so the seed cannot change anything observed).
- Ruleset: current working tree.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Every runtime statement is marked "not re-probed".

## What was verified (source-verified)

- Flower finishing lines and their parameters: `src/farmbench/engine/value-added-processing.ts:157-195`.
- Register price and its three live callers: `value-added-processing.ts:206`; `tools/registry/value-added-processing.ts:172`; `tools/registry/market-channels.ts:461`; `tools/registry/markets.ts:159`.
- Grade inheritance onto the finished lot: `value-added-processing.ts:845`.
- Grade is not passed at direct settlement: `tools/registry/market-channels.ts:1103`.
- Product settlement uses the flat register price: `tools/registry/markets.ts:215`.
- Nightly spoilage driver and its caller: `value-added-processing.ts:925`; `labor-system.ts:500`.
- Expired-lot gate on the cash outlets: `tools/registry/market-channels.ts:810`; `tools/registry/markets.ts:203`; `tools/registry/markets-specialty.ts:967`.
- Ignored caller price/grade args: `engine/markets.ts:156`; `tools/registry/markets.ts:131`; `tools/registry/market-channels.ts:857`; `tools/registry/value-added-processing.ts:133`.
- Unit mismatch on the direct finished-good path: `tools/registry/market-channels.ts:543-553`; `catalog/data/markets/markets.json:101`.

## What could not be verified

- Any 365-day ledger delta, capacity effect or standing change: the dispatcher probe is not authorized in this audit and the harness was not run.
- Exact bouquet kg produced from a bunch lot: it depends on catalog net weight and harvest quantity, which were not simulated.
- Whether `sell_direct` really returns `INSUFFICIENT_INVENTORY` for a finished bouquet at runtime: derived from the unit filter, not executed.

## Commands/queries used

No shell was available (read/grep/glob/write only). Source was traced with directory-scoped `grep` (include `*.ts`, path `src/farmbench`) and `read` of the files named above. Several `grep` invocations returned no match for strings that were later read directly in the file (e.g. florist programme constants), so every load-bearing symbol was confirmed by a direct `read` rather than by grep alone.

## Evidence-class summary

- source-verified: 6 findings.
- committed-artifact: none used.
- runtime-probed: none.
- historical: none.

## AGENTS.md checklist

The audit brief forbids modifying `lat.md`, source, tests or configuration, so no lat.md update was made, and the lat CLI is not installed, so `lat check` could not be run. The only files written are inside this prompt's output directory.

## Enhancement pass

Re-verified against the current tree (no shell; read/grep/glob only; no dispatcher probe, no model provider, no lat CLI):

- `F61-1` grade inheritance and flat pricing: `value-added-processing.ts:845-850`; `market-channels.ts:1103-1105`; `markets.ts:215-231`.
- `F61-2` unit mismatch: `market-channels.ts:543-557`, `:576-592`; `markets.json:101-108`.
- `F61-3` wrong enabling tool: `market-channels.ts:819-822`; disposal owner `value-added-processing.ts:1003`.
- `F61-4` double standing: `market-channels.ts:1095`, `:1111-1113`; `reputation.ts:109`; `buyer-standing.ts:115-118` (corrected: second application is conditional and uses the same blended score).
- `F61-5` flower lines exist: `value-added-processing.ts:157`, `:170`, `:183`.
- `F61-6` private helper: `markets.ts:145`, caller `:859`.
- New: `NEW-01` unpriced finished-good sale at `sellSpotLot` (`market-channels.ts:1148-1161`; `markets.ts:782-787`, `:924-941`, `:597-613`).
- New: `NEW-02` outlet price divergence (`market-channels.ts:1100-1115`; `market-sale-paths.ts:674-700`; `markets.ts:215-231`).

What could not be re-verified: any 365-day ledger delta, standing change or runtime refusal text - a dispatcher probe is not authorized. The `sell_direct` finished-good failures are derived from source control flow (unit filter, then `sellSpotLot` quote), not executed.

Queries used: `grep` in `src/farmbench` for `sellFinishedGoodLot|IGNORED_SALE_PRICE_ARGS|finishedGoodSaleGate|advanceProcessingNight|advanceStoredCropQuality`, plus direct `read` of the files and line ranges above.

Evidence-class summary: source-verified 6 findings + 2 new; committed-artifact 0; runtime-probed 0; historical 0.

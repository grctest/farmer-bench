# Verification record

## What was and was not performed

- **Done:** full source-first read of the prompt, all non-test `lat.md/*.md` docs (focus: `events-markets`, `community-welfare`, `finance`, `machinery-labor`, `marketing-channels`, `tool-catalog`, `tool-plumbing`, `tools`), root `README.md`, `CHANGELOG.md`, and current `src/farmbench` symbols named in §4.
- **Not done:** no `bun test`, no test harness/CI, no full check chain, no live model/provider call.
- **Not done (explicitly skipped):** fixed-seed dispatcher probe / runtime stepping. Operator did not authorize it; runtime behavior was **not re-probed**. All behavioral statements are static **source-verified** (or **committed-artifact** for catalog data). No claim is made that a dispatcher call path was executed today.
- **Not modified:** source, tests, catalogs, configuration, and `lat.md/` were untouched. Only the eight markdown deliverables in `prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer/` were written.

## §4 symbol-to-source verification

| Prompt-named symbol / path | Current owner (file:symbol) | Result |
|---|---|---|
| `rationedSupplyQuantity` | `engine/supply-shocks.ts#rationedSupplyQuantity` (202–235) | Live; called by quote (market-input-quote.ts#inputMarketQuote), order (input-market.ts#placeInputOrder) and revalidation (supply-shocks.ts#revalidateSupplyShockExposure) |
| `supplyShockPriceMultiplier` | `engine/supply-shocks.ts#supplyShockPriceMultiplier` (113–124) | Live; floored at 1; used in quote and order |
| `withSupplierSettlementStanding` | `engine/input-supplier-standing.ts#withSupplierSettlementStanding` (19–49) | Live; called by `placeInputOrder` for `OK`/`PARTIAL_FILL` |
| `getInputSupplierReputationScore` | `engine/reputation.ts#getInputSupplierReputationScore` (372–381) | Live; per-id key with legacy fallback |
| `REPUTATION_TRUSTED_MIN_SCORE` | `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85` (90) | Present; used by `reputationBand` |
| `lenderStandingTermFactor` | `engine/credit.ts#lenderStandingTermFactor` (902–905) | Live; consumed by `finance.ts#…` (line 458) and `finance/lending-night.ts` (line 77) |
| `market-input-quote.ts` | `tools/registry/market-input-quote.ts#inputMarketQuote` (65–223) | Applies shock multiplier, macro, standing multiplier, `inputAvailability` with persisted stock cap, rationing and substitutes |
| `finance-credit.ts` | `tools/registry/finance-credit.ts#financeCreditToolEntries` (`request_credit` 21.6, `record_returned_payment` 21.95, `clear_supplier_hold` 21.96) | Hold gate and clearing present with enabling tool |
| `scoring.ts#computeNav` | `engine/scoring.ts#computeNav` (1032–1038) → `navCore` | Reads shared ledger/inventory; no separate shock/standing NAV counter |
| `systems.ts` | `engine/systems.ts#catalogSystemOptions` (75–114), `#createStandardSystems` (152–220) | Shock system always on (`shocksEnabled = true`), assembled after `markets` |
| `market-system.ts` | `engine/market-system.ts#createMarketSystem` (call to `deliverDueInputOrders` at ~987) | Morning delivery settles scheduled inputs |
| `finance-system.ts` | `engine/finance-system.ts#createFinanceSystem` | Night composer; supplier hold is tool-time, not a Night pass (verified by absent Night caller) |

## §3 gate-by-gate static check

| Gate | Standing | Shock | Hold | Substitution | Expiry |
|---|---|---|---|---|---|
| Exposed | ✓ | ✓ | ✓ | ✓ | ✓ |
| Reachable | ✓ | ✓ | ✓ | ✓ | ✓ |
| Executed | ✓ | ✓ | ✓ | ✓ | ✓ |
| Effective | ✓ | ✓ | ✓ | ✓ | ✓ |
| Observable/recoverable | ✓ | ✓ | ✓ | ✓ | ✓ |
| Settled/durable | ✓ | ✓ | ✓ | ✓ | ✓ |
| Repeatable/economical | ✓ | ✓ | ✓ | ✓ | ✓ |

A helper/constant was credited only where a live caller was found. Notable "no live caller" checks: `scheduleHaulBooking` (marketing docs) is advisory-only and unrelated to this strategy; `lenderStandingTermFactor` is a lender-reputation term factor, distinct from the supplier hold; `environmentalQualityBreakdown` prices neighbour/landlord standing, not input-supplier standing (the latter is a priced relationship, by design).

## Label inventory

- **source-verified:** all stage traces, gate verdicts, findings, and resolved-item confirmations above.
- **committed-artifact:** `catalog/data/supply-shocks/shocks.json` probabilities/durations/substitutes; published constants (`FALLBACK_SHOCK_MULTIPLIER`, `SUPPLIER_REINSTATEMENT_FEE_CENTS`). These are dated committed data, not runtime proof.
- **runtime-probed:** none.
- **historical:** none (target folder was empty on first read; the prompt's implementation notes were treated as leads only).

## Deliverable integrity

Report folder: `prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer/`
Files: `README.md`, `01-standing.md`, `02-shock.md`, `03-hold.md`, `04-substitution.md`, `05-expiry.md`, `findings-and-fixes.md`, `verification.md`.
No report file was written anywhere else.

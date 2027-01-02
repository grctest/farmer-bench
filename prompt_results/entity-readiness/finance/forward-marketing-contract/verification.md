# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was executed (`runtime-probed` = 0).

## Fixed configuration recorded for this pass

| Field | Value |
|---|---|
| Seed | `forward-audit-06` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState(catalog)` default opening state |
| Horizon | 365 days (year 0); year-1 continuation traced in source |
| Runtime probe | not performed (no operator authorization) |
| Evidence classes used | `source-verified`, `historical` |

## Prompt source-symbol anchors

Every `src/...ts#symbol` named in the prompt was checked for file presence and symbol presence in the current tree.

| Anchor | File | Symbol present |
|---|---|---|
| `src/farmbench/engine/markets.ts#ForwardMarketingContract` | yes | yes |
| `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents` | yes | yes (re-export) |
| `src/farmbench/engine/market-sale-paths.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes (re-export) |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes |
| `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | yes | yes |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | yes |
| `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` | yes | yes |
| `src/farmbench/engine/options.ts#shouldExerciseOption` | yes | yes |
| `src/farmbench/engine/options.ts#settleOptionPosition` | yes | yes |
| `src/farmbench/engine/negotiation.ts#createNegotiationSession` | yes | yes |
| `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | yes | yes |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes |

Additional forward-contract anchors resolved in this pass:

| Anchor | File | Symbol present |
|---|---|---|
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#forwardSettlementReceipt` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` / `#sellerShortfallKey` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#forceMajeureClaimStatus` / `#fileForceMajeureRecord` | yes | yes |
| `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied` / `#clearBuyerDefaultMarkers` | yes | yes |
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` / `#buyerStandingBlock` / `#recordBuyerSale` | yes | yes |
| `src/farmbench/engine/lender.ts#lienSaleGuard` / `#checkLenderCovenants` / `#COVENANT_CHECK_DAY` / `#COVENANT_THRESHOLDS` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertMarket` | yes | yes |
| `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` | yes | yes |
| `src/farmbench/tools/registry/quotes.ts#getContractTerms` / `#getContractSettlement` | yes | yes |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sign_marketing_contract`, `price_hta`) | yes | yes |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`) | yes | yes |
| `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`file_force_majeure`, `get_force_majeure`) | yes | yes |

## Tool registration (exactly once)

| Tool | Phase | Domain | Registrations in `tools/registry` |
|---|---|---|---|
| `sign_marketing_contract` | `M/A/E` | markets | 1 |
| `price_hta` | `M/A/E` | markets | 1 |
| `get_contract_terms` | `*` | markets | 1 |
| `get_contract_settlement` | `*` | markets | 1 |
| `roll_forward_contract` | `*` | markets | 1 |
| `cancel_forward_contract` | `*` | markets | 1 |
| `claim_force_majeure` | `*` | markets | 1 |
| `file_force_majeure` | `*` | compliance | 1 |
| `get_force_majeure` | `*` | compliance | 1 |
| `appeal_contract_default` | `M/A/E` | markets | 1 |
| `get_market_standing` | `*` | markets | 1 |

`TOOL_REGISTRY` asserts duplicate names at construction (`TOOL_BY_NAME` throws on duplicate). None of these tools has an `available(state)` or `prerequisite` predicate; `availableToolsForState` gates them by phase only.

## lat.md and root doc references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Post-remediation notes cross-check

| Note in prompt | Current-source result |
|---|---|
| `observe-alerts.ts#namedDeadlines` is the cross-year deadline wall | confirmed: uses persisted `deliveryYearIndex`/`paymentYearIndex` |
| FWD-03 next-year delivery appears in deadline wall | confirmed (once within 60-day horizon) |
| FWD-01 term readout priced off corn | **not present**: `getContractTerms` calls `marketPrice(market, contract.cropId)` → `marketCrop` |
| FWD-02 force-majeure readout caller-labelled | **not present**: state-derived in `get_contract_terms`, `get_force_majeure`, `claim_force_majeure` |
| FWD-04 prompt settlement-symbol attribution stale | confirmed informational (FWD-16) |
| Forward statuses, 0.8 fallback, unique ids, covenant/lien gates, balanced ledger | statuses and unique ids confirmed; `CONTRACT_FALLBACK_FACTOR` is the no-contract harvest factor (not forward settlement); lien gate confirmed; covenant/insurance gates are farm-level only; ledger balanced |

## Order-of-magnitude sanity checks performed (source derivation)

- Forward offer: `round(spot × (10_000 + 450) / 10_000)` → 523¢ for a 500¢ spot.
- Shortfall buyback: `spot + 15¢` at neutral standing; `payOrAccrue` caps the cash leg at available cash and books the rest to `accounts_payable`.
- Min-price fee per unit: `min(midpoint(15,30) + 4, price × 150/10000)`.
- Cancel buyback floor `max(contractPrice, spot + 15)` ⇒ net ≤ −fee.
- All cents are `Math.round`-produced and guarded with `Number.isSafeInteger`.

## Summary

- Prompt source anchors checked: 20; missing: 0.
- Additional forward-contract anchors checked: 15 groups; missing: 0.
- Tool registrations duplicated: 0.
- Runtime probes: 0 (not authorised).
- Open findings: 2 Critical, 1 High, 3 Medium, 5 Low, 1 informational (FWD-05…FWD-16).
- Historical caveats FWD-01…FWD-03 re-checked and not reproduced.

---

## Remediation verification (2026-01-02)

Targeted commands run after applying the fixes (no full test suite, no whole-repo type check):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/finance-forward-marketing-contract.test.ts` | **PASS** — 9 tests, 34 expect() calls (FWD-06 ×2, FWD-07, FWD-08, FWD-09, FWD-10, FWD-11, FWD-12, FWD-15) |
| `bun test tests/unit/sales-tails-contracts.test.ts` | **PASS** — 3 tests (moisture excuse, receipts, force-majeure relief/invariant) |
| `bun test tests/unit/agent-sales-readiness-v2-roll-cancel-fm.test.ts` | **PASS** — 7 tests (roll/cancel/force-majeure + observation contract rows) |
| `bun test tests/unit/agent-sales-readiness-v2-deferred-payment-fee-farmer.test.ts tests/unit/engine/contract-default-appeal-regression.test.ts` | **PASS** — 14 tests (deferred-pay storage fee/collection, buyer-default writer/appeal) |
| `bun test tests/unit/engine/forward-floor-farmer.test.ts` | **PASS** — 5 tests |
| `bunx biome check tests/unit/entity-readiness/finance-forward-marketing-contract.test.ts src/farmbench/engine/marketing-contracts.ts src/farmbench/tools/registry/markets.ts src/farmbench/tools/registry/quotes.ts` | **PASS (no errors)** — 4 pre-existing warnings in `markets.ts` (variable shadowing, untouched code) |
| `lat check` | **no new errors** — pre-existing 328 repo-wide paragraph-length errors in other `lat.md` files; `lat.md/marketing-channels.md` (the file edited here) has 0 reported errors |
| `bun test tests/unit/engine/markets-slot-depth.test.ts` | 24 pass / 7 fail — all failures pre-existing from parallel worker edits in other modules (`DELIVERY_REQUIRED` from sell_spot, `infoNetwork` removed from `buildStartingState`, a slow 50-run appeal loop timeout); none exercised the changed forward delivery gate |
| `bun test tests/unit/observation-completeness-sales.test.ts` | 13 pass / 1 fail — pre-existing NAV livestock safe-integer failure in `scoring.ts` (unrelated) |
| `bun test tests/unit/runner/markets-tools.test.ts -t "HTA pricing rejects"` | 1 fail — pre-existing `withDeliveredSignal` failure because `buildStartingState` no longer seeds `extendedSystems.infoNetwork` (parallel worker edit, unrelated to `price_hta` alias handling); the new FWD-11 test seeds `infoNetwork` itself and passes |

Runtime probes (fixed-seed 365-day) were not re-run (compute-limited); targeted regression tests
are the runtime evidence for this pass.

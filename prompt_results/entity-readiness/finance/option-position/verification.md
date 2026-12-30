# Verification register — option position

Re-derived on **2026-12-29** against the current `src/` and `lat.md/` tree.
Evidence class for every row: **source-verified**. No `runtime-probed` and no `committed-artifact`
claim is made in this pass.

## Scenario recorded for all evidence

| Field | Value |
|---|---|
| Instrument | `option position` (`Option`: purchased/written call/put with premium and exercise decision) |
| Ruleset | `realism_v1` (the only ruleset, `lat.md/architecture.md`) |
| Opening scenario | `createRun` default opening state: year 0, day 1, 365-day horizon (`DAYS_PER_CROP_YEAR`) |
| Horizon | 365 days (one crop year), plus a second-year persistence check |
| Seed | `option-position-audit-1` (declared; not executed) |
| Runtime probe | **none** (would require explicit operator authorization) |

## Not run

- `bun test`, the full check chain, any live model provider.
- Any fixed-seed public-dispatcher probe. All statements about runtime behaviour are marked
  *not re-probed*.

## Source symbol register

| Symbol | File present | Symbol present | Exported | Occurrences in `src/` | Role |
|---|---|---|---|---|---|
| `optionCatalogPremiumCentsPerUnit` | yes | yes | yes | 7 | catalog floor |
| `quoteOptionPremiumCents` | yes | yes | yes | 5 | engine quote |
| `optionPremiumCentsPerUnit` | yes | yes | yes | 3 | published premium |
| `optionMarginCents` | yes | yes | yes | 2 | short margin |
| `optionContractExpirySeries` | yes | yes | yes | 4 | listed expiry |
| `openOptionPosition` | yes | yes | yes | 3 | open engine |
| `optionIntrinsicValueCents` | yes | yes | yes | 7 | intrinsic |
| `optionTimeValueCents` | yes | yes | yes | 5 | time value (F-01) |
| `optionMarkValueCents` | yes | yes | yes | 7 | mark |
| `OPTION_MAINTENANCE_MARGIN_RATE` | yes | yes | yes | 2 | 0.2 maintenance |
| `optionNightMark` | yes | yes | yes | 5 | nightly mark record |
| `optionInTheMoney` | yes | yes | yes | 5 | moneyness |
| `shouldExerciseOption` | yes | yes | yes | 2 | exercise rule |
| `settleOptionPosition` | yes | yes | yes | 5 | settlement engine |
| `optionExpired` | yes | yes | yes | 5 | expiry predicate |
| `optionSettlementCashFlowCents` | yes | yes | yes | 5 | cash delta |
| `optionMarginCallCents` | yes | yes | yes | 9 | margin call |
| `standingPriceFactor` | yes | yes | yes | 3 | standing premium |
| `openPositionMarkToMarketCents` | yes | yes | yes | 4 | NAV mark |
| `futuresMaintenanceFloorCents` | yes | yes | yes | 8 | standing-aware futures floor (not options) |

Tool registrations (`src/farmbench/tools/`):

| Tool | File | Registered | Notes |
|---|---|---|---|
| `get_options` | `registry/advanced-systems.ts` | once (order 111) | domain `options`, `phase: '*'`, read-only |
| `open_option` | `registry/advanced-systems.ts` | once (order 121) | domain `options`, `phase: '*'` |
| `settle_option` | `registry/advanced-systems.ts` | once (order 122) | domain `options`, `phase: '*'` |
| `get_option_contracts` | `registry/quotes.ts` | once (order 74.4) | domain `markets`, `phase: '*'`, read-only |

No placeholder/shadow registration, no duplicate tool names (`TOOL_BY_NAME` throws on duplicate).

## Prompt-cited anchors re-checked

| Anchor | Present | Evidence class |
|---|---|---|
| `engine/options.ts#optionPremiumCentsPerUnit` | yes | source-verified |
| `engine/insurance-engine.ts#createInsurancePolicy` | yes (10 occurrences in file) | source-verified |
| `engine/insurance-engine.ts#indemnityCents` | yes | source-verified |
| `engine/negotiation.ts#createNegotiationSession` | yes (12) | source-verified |
| `engine/markets.ts#ForwardMarketingContract` | yes (16) | source-verified |
| `engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | yes | source-verified |
| `engine/market-system.ts#futuresSettlementEntries` | yes (18) | source-verified |
| `engine/reputation.ts#COUNTERPARTY` | yes (29) | source-verified |
| `engine/reputation.ts#reputationPriceMultiplier` | yes | source-verified |
| `engine/reputation.ts#recordDefaultReputation` | yes | source-verified |
| `engine/tick.ts#runTick` | yes (4) | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes (5) | source-verified |
| `engine/scoring.ts#computeNav` | yes (10) | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | source-verified |
| `tools/registry/finance.ts#financeToolEntries` | yes | source-verified |
| `tools/registry/finance-credit.ts#financeCreditToolEntries` | yes | source-verified |
| `tools/registry/markets.ts#marketsToolEntries` | yes | source-verified |
| `tools/registry/quotes.ts#quotesToolEntries` | yes | source-verified |
| `engine/options.ts#shouldExerciseOption` | yes | source-verified |
| `engine/options.ts#settleOptionPosition` | yes | source-verified |
| `engine/options.ts#optionSettlementCashFlowCents` | yes | source-verified |
| `tools/registry/advanced-systems.ts#open_option` | yes | source-verified |

## Design-doc references checked (`lat.md/`)

`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/events-markets.md`,
`lat.md/information-programs.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`,
`lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus `README.md` and `CHANGELOG.md` — all present.

Consistency notes from the docs vs source:

- `lat.md/enterprise-economics.md` describes the premium split and `OPTION_MAINTENANCE_MARGIN_RATE` 0.2
  accurately, but does not describe the mark-to-market formula (F-01) or the standing gap (F-02).
- `lat.md/finance.md` states `futuresMaintenanceFloorCents` raises the **futures** floor from standing;
  the option floor does not use it (F-02). This matches source, so the prompt note that it is
  "shared with the option/market seam" is broader than the code.
- `lat.md/finance.md` says `get_upcoming_obligations` names loan, covenant, option, futures and
  contract deadlines; source confirms option deadlines are included, but only for the current crop
  year (F-07).

## Prior-audit caveat re-checks

| Caveat | Current source check | Status |
|---|---|---|
| OP-01 caller expiry (resolved per prompt) | `open_option` validates `expiresYearIndex`/`expiresDay` against `optionContractExpirySeries`; outside → `VALIDATION_ERROR` (`allowedSeries`), past-dated → `VALIDATION_ERROR` from `openOptionPosition`; capped dates echoed in `ignoredArgs` | resolved |
| OP-02 standing not in stored premium (resolved per prompt) | `openOptionPosition` stores `premiumCentsPerUnit` from `optionPremiumCentsPerUnit(..., standingScore)`; ledger posts `premiumCentsPerUnit × quantity` | resolved |
| OP-03 fractional quantity → harness error | `open_option` try/catch around `openOptionPosition` catches `RangeError` → `VALIDATION_ERROR`; schema leaves `quantity` untyped | not reproducing; residual F-04 |
| OP-04 `floorPriceCentsPerUnit` dead on position | schema admits it, handler echoes it in `ignoredArgs`, position has no floor field | present (F-05) |
| OP-05 economics not evidenced | no runtime probe; no source-only profitability claim | present (stage 9) |

## What this pass proves and does not prove

**Proved (source-only):**
- The four option tools are registered exactly once, provider-visible, and available from the opening
  state in every phase.
- `open_option` validates contract/side/strike/quantity/expiry/cash, posts the premium (and short
  margin) plus one exchange fee, records a monotonic unique id, and every rejection returns the input
  state unmodified.
- `settle_option` prices from `marketPrice`, ignores caller `underlyingPriceCents`/`exercise`, guards
  duplicate settlement and early short settlement, and posts balanced settlement/margin/fee legs.
- `advanceFinancialLifecycles` auto-settles expired options once at Night via the same engine
  helpers; `markOptionsToMarket` and `postOptionMarginCalls` persist nightly marks and margin calls.
- NAV includes open options (`openPositionMarkToMarketCents`), and the ledger/state invariants cover
  the option row (core fields) and balanced postings.
- A source-arithmetic inconsistency exists in the mark value at entry (F-01).

**Not proved:**
- Any runtime success or failure (no dispatcher probe).
- That a 365-day agent run reaches a terminal state without harness faults (not executed).
- Profitability of the instrument for an autonomous agent (OP-05).
- That the second-year persistence works at runtime (source shows the shapes persist, but no probe).

## Limitations

- Hand-computed figures (F-01) use the checked-in catalog and code constants; a runtime probe could
  confirm the exact integer rounding.
- `lat.md` is treated as the implementation map per the prompt; no `plans/` or `deferred/` were read.

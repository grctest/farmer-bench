# Stage 5 — Options hedge

**Status: source-supported pricing/settlement; defects F-03 (Medium), F-04 (Medium), F-08 (Low).**

Run identity: 365-day season; `seed` / `rulesetId` / opening scenario not exercised. All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | `open_option` (order 121), `settle_option` (122), `get_options` (111); one registration each; `options` domain; phase `*`. Schema exposes `contractId`/`contract_id`, `side`, `quantity`, `strikeCentsPerUnit`, `positionId`, `exercise`, `underlyingPriceCents`, `volatilityPct`, expiry fields. | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` |
| Reachable | Pass | Contract must exist in `catalog.options.contracts`; `open_option` checks available cash for premium/margin/fee; `settle_option` only requires an open position. No physical-exposure check (F-03). | `open_option`/`settle_option` handlers |
| Executed | Pass | `openOptionPosition` validates strike band (`validateStrike`), positive integer quantity, listed expiry; premium from `optionPremiumCentsPerUnit` (intrinsic + sqrt-time, floored by catalog); short margin `strike × qty × margin_pct`; ledger postings for premium, margin and exchange fee. `settleOptionPosition` exercises on moneyness. | `src/farmbench/engine/options.ts#openOptionPosition`, `#optionPremiumCentsPerUnit`, `#optionMarginCents`, `#settleOptionPosition`, `#shouldExerciseOption` |
| Effective | Pass | Caller `underlyingPriceCents` and `exercise` are ignored and echoed; engine `marketPrice(market, underlying)` drives intrinsic/time value and exercise; positions cannot settle twice; short early settle refused by `optionExpired`. | `settle_option` handler; `#optionExpired`, `#settleOptionPosition` |
| Observable | Pass | `get_options` returns `intrinsicValueCents`, `markValueCents`, `markPriceCents`, `markSource`, `maintenanceMarginPct`, `marginCallCents`, `enablingTool`; option expiry surfaces in named deadlines. | `get_options` handler; `observe-alerts.ts` |
| Settled/durable | Partial | Night `markOptionsToMarket` persists marks; `postOptionMarginCalls` posts maintenance calls; `advanceFinancialLifecycles` auto-settles at expiry; margin released; NAV includes option mark. **But** Night margin calls debit cash with no funding check (F-04). | `src/farmbench/engine/market-system.ts#markOptionsToMarket`, `#postOptionMarginCalls`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`; `#openPositionMarkToMarketCents` |

## Trace

- **Open** (`open_option`): finds catalog contract → validates side, position-id uniqueness/monotonic `OPT-` id, listed expiry (`optionContractExpirySeries`), strike band, positive integer quantity; derives underlying from engine close; computes premium (catalog floor, intrinsic + sqrt-of-time, standing factor ±10%); computes short margin; posts premium/margin/exchange fee. Records `ignoredArgs` for caller marks, `floorPriceCentsPerUnit`, `volatilityPct`, `exercise`, clamped expiry fields.
- **Settle** (`settle_option`): finds open position; refuses short before expiry (`PRECONDITION_FAILED`); refuses already-settled (`ALREADY_SETTLED`); derives exercise from `optionInTheMoney` at engine close; posts settlement cash flow (`optionSettlementCashFlowCents`: no premium paid twice; long gets intrinsic; short pays intrinsic), releases short margin, charges settlement exchange fee under once-key `option-exchange-fee:<id>:settle`.
- **Expiry**: `advanceFinancialLifecycles` auto-settles expired positions via the same helpers, marks `exercised`/`expired`, and skips non-open positions so a manual settle and Night settle cannot double-post.
- **Night marks/margin**: `markOptionsToMarket` persists `markValueCents`/`markPriceCents`; `postOptionMarginCalls` computes required at `OPTION_MAINTENANCE_MARGIN_RATE=0.20` minus posted margin and posts a margin call instead of respecting cash (F-04). `get_options` uses `max(optionMaintenanceMarginPct(), FUTURES_MAINTENANCE_MARGIN_RATE*100)` for its displayed rate.
- **NAV**: `computeNav` adds `futuresMarginAssetCents(state) + openPositionMarkToMarketCents(state, clock)`, so option marks are included.
- **Hedge constraint**: no code path links option exposure to physical grain, contracts, or inventory; `open_option`/`settle_option`/`get_options` have no coverage gate or readout (F-03 = the open V35-02 note confirmed at source).
- **Contract size**: catalog `contract_size` (5,000) is loaded and exposed but not enforced as a lot size in order quantity (F-08).

## Conclusions

Premium/margin/exercise/expiry mechanics are engine-priced and cannot be caller-forged, and double settlement is blocked. The persona promise of using options only as a pure physical hedge is **not** enforced, Night margin calls can overdraw cash without a cure path, and lot size is advisory; these prevent marking the stage fully functional.


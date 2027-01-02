# Findings and fixes — option position

Re-derived 2026-12-29 from the current tree for `prompts/plan-prompt/finance-04-option-position.md`.
Evidence class: **source-verified** only (no runtime probe, no `bun test`).

Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift).

## Summary

| Id | Severity | Where | Finding |
|---|---|---|---|
| F-01 | High | `options.ts#optionTimeValueCents` / `#optionMarkValueCents`; `market-system.ts#optionMarkOf` / `#openPositionMarkToMarketCents` | Mark-to-market values a freshly opened position at intrinsic + 20% of the *whole* premium, not the premium paid. An OTM long is marked at ~20% of cost (P&L −79%); a deep-ITM long is marked above cost (unearned NAV gain). |
| F-02 | Low | `market-system.ts#optionMarkOf`, `#postOptionMarginCalls`; `financial-lifecycle.ts#advanceFinancialLifecycles`; `options.ts#optionMarginCallCents` | Option maintenance margin/floor ignores persisted standing; the standing-aware `futuresMaintenanceFloorCents` is not shared with options. |
| F-03 | Low | `tools/registry/quotes.ts#getOptionContracts` | Contract board quotes at neutral standing and a fixed 30-day remaining time, so the displayed premium can differ from the premium `open_option` charges. |
| F-04 | Low | `tools/input-schema-fallbacks.ts#toolArgSchema` + `open_option` schema | `quantity` and `strikeCentsPerUnit` are untyped numbers in the provider schema; fractional quantity is rejected only in the handler. (OP-03 no longer produces a harness error.) |
| F-05 | Low | `tools/registry/advanced-systems.ts#openOptionTool` | `floorPriceCentsPerUnit` is admitted and echoed but is dead for plain options (OP-04). |
| F-06 | Low | `catalog/data/options/contracts.json#contract_size` + `get_options` | Contract size (5,000 bu) is published but not enforced; `quantity` is per underlying unit. |
| F-07 | Low | `tools/registry/finance.ts#upcomingNamedDeadlines` | `get_upcoming_obligations` filters option expiries to `expiresYearIndex === clock.yearIndex`, dropping a rolled series. |
| F-08 | Low | `state/invariants-advanced-systems.ts#assertOptionsPosition` | New persisted mark fields (`markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`, `pnlCents`, `marginFloorCents`) are not validated. |
| F-09 | Low | `tools/registry/advanced-systems.ts#settleOptionTool` response | `data.cashCents` is the lifetime position cash (includes premium paid at open), not the settlement delta; the delta is a separate field. |
| F-10 | Low | `tools/registry/advanced-systems.ts#settleOptionTool` vs `financial-lifecycle.ts#advanceFinancialLifecycles` | Manual settle uses raw `marketPrice` (0 if missing) while Night auto-settle falls back to the strike. |

## F-01 (High) — option value / NAV mark does not reconcile to the premium

**Evidence (source-verified, arithmetic).**

`src/farmbench/engine/options.ts#optionTimeValueCents` computes

```
round(premiumCentsPerUnit × quantity × sqrt(remaining/totalDays) × (volatilityPct/100) × sign)
```

using the **stored whole premium**, which already contains intrinsic value and the quoted time
value. `#optionMarkValueCents = optionIntrinsicValueCents + optionTimeValueCents`, and
`market-system.ts#openPositionMarkToMarketCents` adds that mark to the NAV `margin` bucket;
`#optionMarkOf` sets `pnlCents = mark − entry`.

Worked example (source constants: `opt-corn-call-dec`, `premium_pct 4`, expiry run-day 324, corn
`basePriceCents` 500, day 1, qty 1,000, standing 50):

| Case | Premium quoted/paid | Entry mark | `get_options` P&L | NAV change at open |
|---|---|---|---|---|
| Long call K=400 (ITM 100¢) | 103,000¢ | 121,000¢ | **+18,000¢** | **+18,000¢** |
| Long call K=600 (OTM) | 24,000¢ | 5,000¢ | **−19,000¢** | **−19,000¢** |

Neither number is an economic move — no underlying price changed. The first is an unearned NAV
gain (buy deep-ITM long and the score/covenant `debt_to_nav` improve); the second is a phantom loss
of ~79% of the premium.

**Fix (exact file/symbol).** Split the quoted premium into its intrinsic and time components and
persist the time component (e.g. hold `timeValueCentsPerUnit` on the position, or recompute the
time component from the catalog floor exactly as `quoteOptionPremiumCents` does) and change
`options.ts#optionTimeValueCents` to decay only that component. Ensure the invariant:
`optionMarkValueCents(position, U_at_open, day_at_open) === premiumCentsPerUnit × quantity` for a
freshly opened position (i.e. `pnlCents === 0` at entry).

**Regression scenarios.**

- *Positive:* open a long ITM and a long OTM call on day 1 at the engine close; assert
  `get_options.markValueCents == premiumCents` and `pnlCents == 0` for both; assert
  `computeNav` afterwards equals the pre-open NAV minus fees.
- *Negative:* after the underlying moves up, assert the mark rises by exactly the delta in
  intrinsic for a long call (no extra volatility term), and at expiry equals intrinsic.

## F-02 (Low) — option margin ignores standing

`market-system.ts#optionMarkOf` computes the short margin floor with `optionMaintenanceMarginPct()`
only; `postOptionMarginCalls` and `advanceFinancialLifecycles` likewise; `futuresMaintenanceFloorCents`
(standing-aware) is used only for futures. `lat.md/finance.md` describes
`futuresMaintenanceFloorCents` as the shared standing-aware margin authority; the option seam does
not consume it.

**Fix.** Add a shared `optionMaintenanceFloorCents(state, position, markCents)` in
`options.ts` that reads `getReputationScore(state, COUNTERPARTY.processor)` and applies
`standingPriceFactor`, and call it from `optionMarkOf`, `postOptionMarginCalls`,
`advanceFinancialLifecycles` and `get_options` (so the published call equals the charged call).

**Regression scenarios.**

- *Positive:* lower the processor score and assert `get_options.marginCallCents` and the Night
  charge both rise by the same ratio.
- *Negative:* with a neutral score (50) the floor is unchanged from today's `0.2 × underlying × qty`.

## F-03 (Low) — stale contract board quote

`quotes.ts#getOptionContracts` calls `quoteOptionPremiumCents` without `standingScore` and with
`daysRemaining = numberArg(input, 'daysRemaining', 30)`, while `open_option` prices with the
persisted standing and the real days to the listed series. The board can be off by up to ±10%
(standing) plus the time term.

**Fix.** Pass `standingScore: getReputationScore(state, COUNTERPARTY.processor)` and derive
`daysRemaining` from `optionContractExpirySeries(contract, clock.yearIndex, clock.day)` in
`getOptionContracts`, matching the premium `open_option` will charge.

**Regression scenarios.**

- *Positive:* compare `get_option_contracts.quotedPremiumCentsPerUnit` (no strike override, real
  days) with the `open_option` premium (same strike, qty 1) — they must be equal.
- *Negative:* an explicit `daysRemaining` query still echoes the query without changing state.

## F-04 (Low) — untyped numeric args at the boundary

`input-schema-fallbacks.ts#toolArgSchema` leaves `quantity` (not in `TYPED_TOOL_ARGS`, no numeric
suffix) and `strikeCentsPerUnit` (`type: number`) without an `integer` constraint. A fractional
quantity passes AJV and is rejected only by `requirePositiveQuantity` inside `open_option`, which
returns `VALIDATION_ERROR`. OP-03's "harness error" no longer reproduces because the handler catches
the `RangeError`.

**Fix.** Add `quantity: { type: 'integer', minimum: 1 }` and
`strikeCentsPerUnit: { type: 'integer', minimum: 1 }` to `TYPED_TOOL_ARGS` (or per-tool in
`schemaWithExtraArgs('open_option', ...)`).

**Regression scenarios.**

- *Positive:* `open_option` with `quantity: 2` validates and opens; with `quantity: 2.5` the
  boundary returns `VALIDATION_ERROR` with path `/quantity` (no state change).
- *Negative:* the handler still returns `VALIDATION_ERROR` if a direct caller bypasses AJV.

## F-05 (Low) — dead `floorPriceCentsPerUnit` on plain options (OP-04)

`openOptionTool` admits `floorPriceCentsPerUnit` in its schema, echoes it in `ignoredArgs`, and never
stores it (`OptionsPositionState` has no floor field; `structuredMarketingPayoffCents` is not called
from the option path).

**Fix.** Either remove the key from the `open_option` schema (it belongs to structured marketing
products) or route it to the structured-marketing product that stores a floor. Do not leave a
documented-but-dead field.

**Regression scenarios.**

- *Positive:* `open_option` with `floorPriceCentsPerUnit` returns it in `ignoredArgs` and does not
  change the premium or the stored position.
- *Negative:* a structured-marketing call that actually stores the floor is unaffected.

## F-06 (Low) — `contract_size` not enforced

`catalog/data/options/contracts.json` publishes `contract_size: 5000` (bu); `observe.ts` includes it
in the catalog view, but `optionMarginCents`/`optionPremiumCentsPerUnit` take a raw `quantity` with
no multiple/contract translation.

**Fix.** Either document `quantity` as bushels (and drop `contract_size` from the published contract
view or mark it informational), or enforce `quantity % contract_size === 0` (or scale) in
`open_option`.

**Regression scenarios.**

- *Positive:* opening with `quantity: 5000` works and the premium is `premiumCentsPerUnit × 5000`.
- *Negative:* if enforced, `quantity: 1` returns `VALIDATION_ERROR` naming `contract_size`.

## F-07 (Low) — `get_upcoming_obligations` drops next-year option expiries

`tools/registry/finance.ts#upcomingNamedDeadlines` adds `option_expiry:<id>` only when
`position.expiresYearIndex === state.clock.yearIndex`, and its helper compares only `dueDay`. A
contract opened after its listed expiry (series rolled to `yearIndex + 1`) is therefore invisible to
`get_upcoming_obligations` even with a 365-day horizon. `buildObservation` (`namedDeadlines`) does
use `dueYearIndex` and shows it within 60 days.

**Fix.** Use `daysUntilYearDay(position.expiresYearIndex, position.expiresDay, state.clock.yearIndex, state.clock.day)`
(or the shared `namedDeadlines` helper) in `upcomingNamedDeadlines` so wrapped years are included.

**Regression scenarios.**

- *Positive:* an option expiring next crop year appears in `get_upcoming_obligations` when its
  absolute distance is inside the requested horizon.
- *Negative:* an option outside the horizon is still omitted.

## F-08 (Low) — mark fields not validated by invariants

`OptionsPositionState` (and the module augmentation in `options.ts`) declares `markValueCents`,
`markPriceCents`, `markYearIndex`, `markDay`, `pnlCents`, `marginFloorCents`, but
`invariants-advanced-systems.ts#assertOptionsPosition` checks only the core fields. A corrupt or
non-integer mark would survive validation and feed NAV.

**Fix.** Extend `assertOptionsPosition` to require each optional mark field to be a finite integer
and `markDay/markYearIndex` to be a valid date; keep it optional for legacy positions.

**Regression scenarios.**

- *Positive:* a position with integer `markValueCents`/`pnlCents` passes.
- *Negative:* a position with `markValueCents: 1.5` or `markDay: 400` throws a `TypeError` naming
  the position.

## F-09 (Low) — ambiguous `cashCents` in `settle_option`

`settleOptionTool` reports `cashCents: settlement.cashCents`. For an expired long this is
`−premiumTotalCents` even though no cash moved (the premium was posted at open;
`settlementCashDeltaCents` is 0). An agent reading `cashCents` can believe it was charged the premium
again.

**Fix.** Rename/split the field in the response (e.g. `lifetimeCashCents` vs `settlementCashDeltaCents`,
or report only `cashDeltaCents`). Keep `realizedCents` as the lifetime P&L.

**Regression scenarios.**

- *Positive:* a long expiry returns `cashDeltaCents == -feeCents` and `settlementCashDeltaCents == 0`.
- *Negative:* an exercisable ITM long returns `settlementCashDeltaCents == intrinsic`.

## F-10 (Low) — missing-price fallback differs between manual and Night settlement

`settle_option` uses `marketPrice(market, position.underlyingCropId)` as-is; if the crop has no
price entry (`marketPrice` returns 0) an in-the-money long put would be paid `K × qty` at
settlement. `advanceFinancialLifecycles` uses `marketPrice(...) || position.strikeCentsPerUnit`,
which treats the option as at-the-money and pays nothing.

**Fix.** Extract one pricing helper (e.g. `optionSettlementUnderlyingCents(state, position)`) and use
it in both paths; when the price is absent, fail closed (return a `VALIDATION_ERROR` when manual, or
treat as at-the-money like Night).

**Regression scenarios.**

- *Positive:* with a priced underlying, both manual and Night settlement produce the same
  `cashCents`/`reason` for the same position and date.
- *Negative:* with a missing price, manual settle returns a rejection (or marks at the strike) and
  never pays the full strike.

## Notes

- Prior audit's OP-01 and OP-02 are resolved in the current tree; OP-03 does not reproduce
  (handler catches `RangeError`); OP-04 is F-05; OP-05 (economics) is unevidenced.
- No source, tests, catalogs, config or `lat.md/` was modified by this audit.

## Implementation status

Implemented and verified on **2026-01-02** against the current working tree. Every finding is now
enforced in source and covered by a passing regression test; no finding is left partial or blocked.
(F-01, F-03, F-06 and F-07 were already landed in the tree since the 2026-12-29 audit and were
re-verified with their existing regression tests.)

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/options.ts`: `openOptionPosition` persists `entryTimeValueCentsPerUnit`; `optionTimeValueCents` decays that base by `sqrt(remaining / listedTerm)`; `quoteOptionPremiumCents` evaluates the same base against `termDays` | `tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts` → `F-02: quote and mark share one time-value base` (entry mark == entry premium, decays to zero at expiry); both pass |
| F-02 | Low | Implemented and verified | `src/farmbench/engine/options.ts`: new `optionMaintenanceFloorCents(state, position, underlyingPriceCents, maintenancePct)` scales `optionMaintenanceRequiredCents` by `standingPriceFactor(getReputationScore(state, COUNTERPARTY.processor))`; `optionMarginCallCents` accepts `standingScore`. Consumers updated: `market-system.ts` (`optionMarkOf`, `postOptionMarginCalls`, `depositFuturesMargin`), `financial-lifecycle.ts` (`advanceFinancialLifecycles`), `tools/registry/advanced-systems.ts` (`get_options`) | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-02: standing-aware maintenance floor` (neutral == base; lowered processor score widens floor and `get_options` publishes the same call) — pass |
| F-03 | Low | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#getOptionContracts` passes `standingScore` from persisted reputation and derives the horizon from `optionContractExpirySeries` (with `termDays: seriesDaysRemaining`) | `tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts` → `pre-trade quote equals the premium open_option charges` — pass |
| F-04 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` per-tool schema now declares `quantity: { type: 'integer', minimum: 1 }` and `strikeCentsPerUnit: { type: 'integer', minimum: 1 }` through `schemaWithExtraArgs('open_option', ...)` | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-04: integer boundary for option arguments` (fractional quantity rejected at `/quantity`, fractional strike at `/strikeCentsPerUnit`, no state change; integer open succeeds) — pass |
| F-05 | Low | Implemented and verified | Removed `floorPriceCentsPerUnit` from the `open_option` provider schema (`advanced-systems.ts#openOptionTool` extras) and from the audited echoed-key registry (`input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS`); stale schema expectation in `tests/unit/final-finance-schema-deadlines.test.ts` updated to the new `quantity`/`strikeCentsPerUnit` keys. The handler keeps echoing a directly-invoked floor in `ignoredArgs` (direct-invoke test unchanged) | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-05: dead floor field is not advertised` (schema omits the key; dispatcher rejects it with `unsupportedArgs: ['floorPriceCentsPerUnit']`) — pass; `tests/unit/tools/enh-option-floor.test.ts` — pass |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` requires `quantity % contract.contract_size === 0` and returns `{ contractSize }` in the `VALIDATION_ERROR` payload | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-06: contract_size is enforced`; `tests/unit/v6-contract-derivatives-marketer.test.ts` → `F-08 option quantity must be a whole contract_size multiple` — pass |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` now delegates to the shared `namedDeadlines(state, yearIndex, day)` (which computes `daysUntilYearDay` across year wrap) and filters by `daysUntil` | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-07: rolled next-year option expiry is visible` — pass |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertOptionsPosition` validates every optional mark field (`markValueCents`, `markPriceCents`, `pnlCents`, `marginFloorCents`, `entryTimeValueCentsPerUnit` as safe integers, non-negative where required) and `markYearIndex`/`markDay` as a valid date via new `optionalInteger` | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-08: persisted mark invariants` (valid mark passes; `markValueCents: 1.5` and `markDay: 400` throw `TypeError`) — pass |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#settleOptionTool` response now exposes `lifetimeCashCents` (was the ambiguous `cashCents`), `cashDeltaCents`, `settlementCashDeltaCents`, `marginReleasedCents`, `feeCents`, `realizedCents` | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-09: settlement delta is unambiguous` (expired long: `settlementCashDeltaCents == 0`, `cashDeltaCents == -feeCents`; ITM long: `settlementCashDeltaCents == intrinsic`) — pass; `tests/unit/engine/negotiation-options-marketing.test.ts` updated to `lifetimeCashCents` — pass |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/options.ts#optionSettlementUnderlyingCents(state, position)` (`marketPrice(...) || strikeCentsPerUnit`) is now used by both `settleOptionTool` (manual) and `advanceFinancialLifecycles` (Night) | `tests/unit/entity-readiness/finance-option-position.test.ts` → `option-position F-10: missing underlying price settles at the strike` (unpriced long put settles at-the-money in both manual and Night paths, never paying the strike) — pass |

### Additional stale test corrected in the same scope

- `tests/unit/engine/enh-slice-09.test.ts` (`option margin disclosure`) still expected the pre-kind-aware
  maintenance basis `mark × qty × rate`. It now derives the expectation from
  `optionMaintenanceRequiredCents` (strike + intrinsic basis), matching the engine contract introduced
  before this pass.

### Documentation refreshed

- `lat.md/enterprise-economics.md`: documents `optionMaintenanceFloorCents` (standing-aware floor shared
  by nightly margin, forced liquidation and `get_options`) and `optionSettlementUnderlyingCents`
  (shared manual/Night settlement price with strike fallback).
- `lat.md/finance.md`: standing paragraph now names `optionMaintenanceFloorCents` beside
  `futuresMaintenanceFloorCents`.
- `lat.md/tests/unit-entity-readiness.md`: added the `finance-option-position` test-spec section for the
  new regression suite.

### Behavior changes (intentional)

- Option maintenance floors and margin calls are now standing-aware: a processor reputation below 50
  widens the short-option floor by up to ~10%, and the `get_options` read publishes the same number the
  Night pass charges. Neutral standing (50) is unchanged.
- `settle_option` no longer returns `cashCents`; callers read `lifetimeCashCents` (lifetime position
  cash) and `cashDeltaCents` / `settlementCashDeltaCents` (incremental cash).
- `open_option` no longer advertises `floorPriceCentsPerUnit` in its provider schema and rejects it at
  the boundary; `quantity` and `strikeCentsPerUnit` are declared integers.
- With a missing crop price, manual option settlement now falls back to the strike (at-the-money), the
  same as Night auto-settlement, instead of pricing a long put at zero underlying.

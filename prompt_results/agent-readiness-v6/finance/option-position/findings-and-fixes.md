# Findings and fixes — option position

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/document/helper drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). Re-derived against current source 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| OP-01 | Medium | source-verified | open | Caller-controlled expiry and floor in `open_option` |
| OP-02 | Medium | source-verified | **NOW-FIXED** | Stored premium now includes the standing factor paid at open |
| OP-03 | Medium | source-verified | open | Fractional quantity misclassified as harness fault |
| OP-04 | Low | source-verified | open | `floorPriceCentsPerUnit` dead on the position |
| OP-05 | Medium | source-verified / committed-artifact | open | No entity-specific seed-1 economics evidence |

## Finding detail

### OP-01 — Caller-controlled expiry and floor
`advanced-systems.ts:712-717,741-749` reads `expiresYearIndex`, `expiresDay`, `floorPriceCentsPerUnit` from args; `openOptionPosition` bounds expiry only by `isYear`/`isDay` (`options.ts:221-234`), so a far-future expiry inflates time value. **source-verified.**
- Exact fix: derive expiry from catalog `expiry_day` + clock, or clamp to a published max tenor; echo floor under `ignoredArgs`.
- Positive regression: an option opens with catalog expiry and engine-quoted premium.
- Negative regression: a far-future caller expiry is ignored/refused with no premium change.

### OP-02 — NOW-FIXED: stored premium now includes standing factor
The prior divergence no longer reproduces. `advanced-systems.ts:726` derives `standingScore` from persisted processor reputation and passes it at `:740`; `openOptionPosition` accepts `standingScore` (`options.ts:219`) and `optionPremiumCentsPerUnit` multiplies by `standingPriceFactor` (`:149-150`); the handler computes `premiumCents = position.premiumCentsPerUnit * quantity` (`:758`). Stored basis and ledger premium now agree at any standing. **source-verified. Remove as resolved.**
- Exact fix: none required.
- Positive regression: at any standing, stored premium x quantity equals the ledger premium.
- Negative regression: a low standing widens both equally; a caller-supplied score is ignored.

### OP-03 — Fractional quantity misclassified as harness fault
`options.ts#requirePositiveQuantity:553-557` still checks only `Number.isFinite` and `> 0`; `numberArg` (`registry-types.ts:401-408`) does not require an integer. A fractional quantity yields a fractional premium; `ledger.ts#validateEntries` requires safe integers and throws a `TypeError` outside the handler's try/catch, mapping to `HARNESS_ERROR`. **source-verified.**
- Exact fix: require a positive safe integer with an upper bound in `requirePositiveQuantity`; throw `ToolInputError`.
- Positive regression: integer quantity posts balanced integer legs.
- Negative regression: fractional quantity returns `VALIDATION_ERROR` with unchanged cash/positions.

### OP-04 — `floorPriceCentsPerUnit` dead on the position
`options.ts:257-259` still stamps the caller floor; its only consumer is `structuredMarketingPayoffCents` for min-price contracts (`:525-531`), not option settlement. **source-verified.**
- Exact fix: wire the floor into an engine-authoritative payoff (subject to OP-01) or stop storing it and echo as ignored.
- Positive regression: a published floor changes payoff only through a live bounded seam.
- Negative regression: no floor field persists without a consumer.

### OP-05 — Entity economics not evidenced
No fixed-seed option driver or published net premium/exercise figure; the scripted README limits itself to reproducibility. **source-verified / committed-artifact.**
- Exact fix: add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cash and two-year continuity.
- Positive regression: recomputed cash matches the ledger.
- Negative regression: a forged mark cannot alter it.

## Now-fixed / resolved items (verified against current source)
**OP-02** is resolved: standing factor now applies to the stored premium consistently with the ledger. All other prior findings reproduce.

## Verified present (no finding)
Catalog premium volatility/floor, engine-close-only settlement with caller mark/exercise ignored, `optionSettlementCashFlowCents` live in `financial-lifecycle.ts`, Night auto-settlement/margin calls, covenant/lien constants, balanced ledger and advanced-systems invariants — all **source-verified**.

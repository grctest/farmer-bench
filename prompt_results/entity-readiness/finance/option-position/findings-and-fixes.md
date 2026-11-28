# Findings and fixes — `option position`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### OP-01 — Medium — Caller-controlled expiry and floor in `open_option`

- **Finding:** `tools/registry/advanced-systems.ts:709-744` reads `expiresYearIndex`, `expiresDay` and `floorPriceCentsPerUnit` from args; expiry is bounded only by `isYear`/`isDay` (`options.ts:549-556`), so an agent can set a far-future expiry and increase time value/premium. The floor is persisted but unused (OP-04). **source-verified.**
- **Fix (exact symbols):** Derive expiry from the catalog contract `expiry_day` and the clock, or clamp to a published maximum tenor; ignore `floorPriceCentsPerUnit` and echo it in `ignoredArgs`.
- **Positive regression:** An option opens with the catalog expiry and engine-quoted premium.
- **Negative regression:** A far-future caller expiry is ignored/refused with no premium change.
### OP-02 — Medium — Stored premium omits the standing factor paid at open

- **Finding:** `advanced-systems.ts:753-761` pays premium from `optionPremiumTotalCents(..., getReputationScore(state, COUNTERPARTY.processor))`, but `options.ts#openOptionPosition:201-258` computes and stores `premiumCentsPerUnit` at the unadjusted quote (`:212-218`) with no `standingScore` parameter. `settleOptionPosition` (`:409`) and `optionSettlementCashFlowCents` (`:469`) read the stored value, so at non-neutral standing the ledger cash and position basis diverge. **source-verified.**
- **Fix (exact symbols):** Add `standingScore` to `OptionOpenInput`, pass it through `optionPremiumCentsPerUnit` in `openOptionPosition`, or pass the engine-quoted per-unit premium from the handler into the position at open.
- **Positive regression:** At any standing, stored premium × quantity equals the ledger premium.
- **Negative regression:** A low standing widens both equally.
### OP-03 — Medium — Fractional quantity misclassified as harness fault

- **Finding:** `options.ts#requirePositiveQuantity:542-546` checks only `Number.isFinite` and `> 0`; a fractional quantity yields a fractional premium from `optionPremiumTotalCents`, and `ledger.ts#validateEntries:411-415` requires positive safe integers. The resulting `TypeError` maps to `HARNESS_ERROR` rather than `VALIDATION_ERROR`. **source-verified.**
- **Fix (exact symbols):** Require a positive safe integer with an upper bound in `requirePositiveQuantity` and throw `ToolInputError`.
- **Positive regression:** An integer quantity posts balanced integer legs.
- **Negative regression:** A fractional quantity returns `VALIDATION_ERROR` with unchanged cash/positions.
### OP-04 — Low — `floorPriceCentsPerUnit` is dead on the position

- **Finding:** `options.ts:255-257` stamps the caller floor on the position; the only consumer of that key is `structuredMarketingPayoffCents` for min-price contracts (`:511-524`), not option settlement or marks. **source-verified.**
- **Fix (exact symbols):** Either wire the floor into an engine-authoritative payoff (subject to OP-01) or stop storing it and echo it as ignored.
- **Positive regression:** A published floor changes payoff only through a live, bounded seam.
- **Negative regression:** No floor field persists without a consumer.
### OP-05 — Medium — Entity economics not evidenced

- **Finding:** No seed-1 option driver or published net premium/exercise figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cash and two-year continuity.
- **Positive regression:** Recomputed cash matches the ledger.
- **Negative regression:** A forged mark cannot alter it.

## Now-fixed / resolved items (verified against current source)

No stale finding in this pack was verified as fixed in current source: OP-01 through OP-05 remain open (see findings-and-fixes.md).

## Verified present (no finding)

`optionPremiumCentsPerUnit` default volatility 20 and catalog floor (`options.ts:48-57,90,136-161`), `standingPriceFactor` wired from persisted processor reputation (`advanced-systems.ts:760`), engine-close-only settlement with caller mark/exercise ignored (`:882-897`), `optionSettlementCashFlowCents` live in `financial-lifecycle.ts:24,93`, Night auto-settlement/margin calls, covenant constants/lien gate (`lender.ts:66-88,661-691`), balanced ledger and advanced-systems invariants — all **source-verified**.

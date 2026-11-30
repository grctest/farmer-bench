# Findings and fixes — coop hedging farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F21-03 — Low — `settle_negotiated_sale` computes quantity as `acceptedOffer

**Finding (source-verified).** `settle_negotiated_sale` computes quantity as `acceptedOffer.quantity` when present, otherwise `numberArg(input, 'quantity', lot.quantity)`. An accepted offer without a persisted quantity leaves sale size caller-controlled (bounded by the lot).

**Fix.** Require the accepted offer to carry a positive quantity and reject when absent, or derive quantity solely from the persisted lot.

**Positive regression scenario (proposed).** Settle an offer with a persisted quantity and assert cash equals agreed price times that quantity.

**Negative regression scenario (proposed).** Supply a caller quantity larger than the accepted offer and assert rejection.

## Resolved since the prior audit

- **F21-01 resolved** — `marketing-contracts.ts#contractRollOutcome` uses the published roll fee and flags out-of-band overrides `ignoredFeeOverride`.

- **F21-02 resolved** — `contractCancelOutcome` defaults to `htaShortfallCancellationFeeCentsPerBu() * quantity` and ignores out-of-band cancellation-fee overrides.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/markets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

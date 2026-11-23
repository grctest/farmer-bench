# Stage 4 — Ecosystem value

Ecosystem credit value is the clearest book-versus-realized mismatch in this lens. The cash side is real: verified credits are paid into cash by the settlement lifecycle and by a tool. The NAV side is not: `ecosystemNavCents` is called only by a read-only reporting tool, and the `computeNav` fold has no ecosystem bucket, even though [[lat.md/marketing-channels#Ecosystem markets]] says it "carries credit value into NAV". An agent cannot rely on the reported credit NAV affecting its score.

## What works

- `ecosystemCreditPaymentCents` (`src/farmbench/engine/ecosystem-markets.ts:302-310`) has live callers in `engine/financial-lifecycle.ts:245-264` (auto-settlement that posts a `cash` debit and `other_income` credit once per record, guarded by the `credits settled` note) and in `tools/registry/advanced-systems.ts:1450` (an explicit settlement tool). The registry fee is available from `ecosystemRegistryFeeCents` (`ecosystem-markets.ts:70,131`) and is read by the tool at `advanced-systems.ts:1287`.
- `ecosystemNavCents` (`ecosystem-markets.ts:313-322`) is a real, bounded calculation: it pays only for `verified` records and nets the registry fee. `ecosystemPermanenceClawback` is live through `cancelEcosystemEnrollmentRecord` (`ecosystem-markets.ts:213-232,222`), so permanence risk is not entirely dead. [[lat.md/marketing-channels#Ecosystem markets]]
- `get_ecosystem_markets` (`tools/registry/advanced-systems.ts:172-207`) exposes per-record and total `navCents` to the agent, so the value is at least observable.

## What is broken or missing for an AI agent

- **Credit book value never enters NAV.** `RawNavSums` (`scoring.ts:94-114`) and `NavBreakdown` (`scoring.ts:33-58`) have no ecosystem field, and `collectRawSums` (`:325-392`) never calls `ecosystemNavCents`. The only production caller is the read-only tool at `advanced-systems.ts:190-202`. The doc claim in [[lat.md/marketing-channels#Ecosystem markets]] is therefore false for scoring.
- **The reported figure is not the settled figure.** The tool reports `ecosystemNavCents` = gross payment minus registry fee (`ecosystem-markets.ts:318-321`), while auto-settlement posts the gross `ecosystemCreditPaymentCents` to cash (`financial-lifecycle.ts:245-264`). There is no live path that debits the reported registry fee from cash, so the "net NAV" figure cannot be reconciled to realized cash.
- **No haircut key exists for the bucket.** `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:497-512`) has no `ecosystem` entry, so even if a bucket were added, a forced-liquidation policy decision would be required.
- **Clawback is not triggered by settlement.** `ecosystemPermanenceClawback` is reachable from `cancelEcosystemEnrollmentRecord`, but the lifecycle auto-settlement path (`financial-lifecycle.ts:230-264`) does not apply it to cash; an early-exit reversal therefore need not reduce realized proceeds.

## How to fix

- Add `ecosystem` to `RawNavSums`, `NavBreakdown`, `collectRawSums`, `assembleNav`, `RAW_HAIRCUTS` and `FORCED_LIQUIDATION_HAIRCUTS`, populated from `state.ecosystemMarkets.records` via `ecosystemNavCents`; add it to `navAssetTotalCents` and the reconciliation identity.
- Route settlement through the net figure: debit the registry fee when paying verified credits (or report gross in the tool), and call the clawback on early exit so reported NAV and realized cash agree.
- Add a seeded test that verifies a verified carbon record raises both `computeNav` and cash by the published amounts, and that the forced basis applies the new haircut.

## Evidence

Source-verified: `ecosystem-markets.ts:70,131,213-232,302-322`; `tools/registry/advanced-systems.ts:172-207,1287,1450`; `financial-lifecycle.ts:230-264`; `scoring.ts:33-58,94-114,325-392,497-512,633-710`. Probe unavailable (F-08).

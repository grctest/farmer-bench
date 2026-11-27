# Stage 4: Premium

**Auditor question.** Trace ipPremiumCents and identityPreservedSettlementCents; is the cap enforced in real cash?

## Design claim

A conforming lot should earn at most the published 500c/bu cap, paid at settlement.

## Source-verified evidence

`engine/specialty-contracts.ts#ipPremiumCents` (`:194-203`) is called by `identityPreservedSettlementCents` (`:323-343`). `tools/registry/markets-specialty.ts:1349-1354` caps the per-bushel premium with `Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, specialtyProgrammePremiumCentsPerBu(...))` and converts pounds-denominated oilseed lots via `oilseedLbPerBushel`; `:1380-1386` passes `passedSpec` derived from `gates.allMet` (`:1262`), ignores caller `passedSpec`/`ipPremiumCentsPerBu` (`:1366-1373`), and posts `ipPayableCents` through `postSpecialtySettlement`.

## Runtime / artifact evidence

Pure-helper probe: 100 bu at 500c commodity + 500c premium → conforming 100,000c, failed 46,000c (commodity less 40c/bu). Runtime-probed pure helper.

## Verdict

**WORKS — cap and failed-lot discount are real and reach the settlement posting.**

## Fix

None.


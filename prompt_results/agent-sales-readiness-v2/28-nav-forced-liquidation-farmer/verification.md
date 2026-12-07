# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified

- Single NAV fold: `collectRawSums` (`scoring.ts:560-666`), `assembleNav` (`:674-722`), `navCore` (`:767-773`), `computeNav` (`:777-783`), `forcedLiquidationBreakdown`/`forcedLiquidationNav` (`:978-985`, `:1107-1113`).
- Haircut table and callers (`:798-869`, `:1392`, `:1430-1487`); terminal posting (`season/attempt.ts:155-187`).
- `scoreFarmRun` basis selection and profit (`scoring.ts:1028-1104`).
- `RANKABLE_OUTCOMES`, `isRankable`, `leastLossRanking` (`runner/rankability.ts:12,71-90,119-136`).
- `growingCropValueCents`/`perennialStandValueCents` and their non-sale callers (`crop-valuation.ts:47-103`; `scoring.ts:1190-1220`; `zone-observability.ts:175-200`; `realism/zone-nav.ts:60-67`).
- `ecosystemNavCents` and payment helper usage (`ecosystem-markets.ts:398,486,596,761-781`).
- Reconciliation identity (`scoring.ts:1159-1188`).

## Not verified (and honestly flagged)

- Whether `inventory` double-counts herd feed reserve (`scoring.ts:565-573`) or `debt` double-counts mortgages already inside `obligations` (`:618-625`, `:1274-1305`). Source alone did not resolve it; it needs a runtime NAV-vs-ledger reconciliation.
- Whether `ecosystemCredits` ever double-counts cash from a same-season credit payment (no cash-posting caller found, but not exhaustively proven).
- Any fixed-seed 365-day NAV outcome (harness not authorized).

## Queries used

- `grep export function computeNav|collectRawSums|FORCED_LIQUIDATION_HAIRCUTS|forcedLiquidationNav|scoreFarmRun|growingCropValueCents|perennialStandValueCents|ecosystemNavCents|RANKABLE_OUTCOMES` over `src/farmbench`.
- `grep MAX_IP_PREMIUM_CENTS_PER_BU`, `grep PHASE_CODES`, `grep ecosystemCreditPaymentCents|defaultEcosystemCreditsCents|ecosystemNavCents`, `grep resaleValueCents` (cross-checks).
- Direct reads: `scoring.ts` (560-1140, 1250-1489), `crop-valuation.ts`, `ecosystem-markets.ts` (760-814), `rankability.ts`, `season/attempt.ts` (150-194), `lat.md/scoring.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | F-28-1..F-28-3, most of F-28-4 |
| committed-artifact | F-28-4 (`lat.md/scoring.md:41`) |
| runtime-probed | 0 |
| historical | 0 |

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

## Enhancement pass

Re-verified against the current tree (no harness, dispatcher probe, model provider or lat CLI run; runtime not re-probed; fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** F-28-1 (`scoring.ts:674-722,767-783,798-820,859-869,1430-1487`; `season/attempt.ts:155-187`), F-28-2 (`crop-valuation.ts:47-103`; `scoring.ts:805-806,1190-1220`), F-28-3 (`scoring.ts:696-697,814-815,1135`), F-28-4 (`scoring.ts:1058-1059,1093-1100`; `lat.md/scoring.md` forced-NAV median text), and the rankability claims (`runner/rankability.ts:12,71-136`).
- **Still not verified:** the pre-existing double-count seams (herd feed reserve inside inventory, mortgage inside obligations) - source alone still does not resolve them and they need a runtime NAV-vs-ledger reconciliation; also whether `weanedHeadPremium` duplicates part of `herd.valueCents`; and any fixed-seed 365-day NAV outcome.
- **Queries used:** grep for `computeNav|collectRawSums|forcedLiquidationNav|forcedLiquidationBreakdown|scoreFarmRun|terminalSettlementPayout|terminalNavAssessment|navCore|assembleNav|reconcileNavBreakdown|FORCED_LIQUIDATION_HAIRCUTS|RAW_HAIRCUTS|SCORING_POLICY_HASH` in `scoring.ts`; `RANKABLE_OUTCOMES|isRankable|leastLossRanking|shouldExcludeFromRanking` in `rankability.ts`; `environmentalQuality|soilServiceCreditCents` over `src/farmbench`; `totalWeanedHeadPremiumCents`; reads of `scoring.ts` (340-419, 555-783, 1020-1149, 1380-1499), `season/attempt.ts` (140-199), `livestock-value.ts` (290-359), `lat.md/scoring.md`.
- **Evidence-class summary:** all four original findings re-confirmed (F-28-4 keeps its committed-artifact component); NEW-01 and NEW-02 are source-verified. No runtime-probed or historical claims were added.

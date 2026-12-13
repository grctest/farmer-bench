# Stage 4 - Toxicity and withdrawal

`assessCopperPoisoning` must change herd health and record the documented withdrawal days that block a sale.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Health changes with dose | Pass | source-verified | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning:764-886` subtracts `healthPenalty`; `assessCopperPoisoning:586-592` scales 6..28 points by severity |
| Deaths are bounded | Pass | source-verified | `deathsHead = floor(head * severity * 0.2)` (`:579-581`); capped at herd head in `applyCopperPoisoning:778-779` |
| Documented withdrawal | Pass | source-verified | `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`:98`), `withdrawalTicks = 112` (`:598-599`) |
| Withdrawal is recorded for the herd | Pass | source-verified | Group `recordTreatment` when no individuals (`:792-818`); per-head `withdrawalUntilYearIndex/Day` stamps otherwise (`:824-868`) |
| Withdrawal blocks sale | Pass | source-verified | `src/farmbench/engine/livestock-sale-gate.ts:653-669` -> `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed:201-245` returns `WITHDRAWAL_BLOCKED` |
| Survives year boundary | Pass | source-verified | Tick-based treatment clock plus `copperWithdrawalUntilDay` year wrap (`:674-689`) |
| Effective NAV | Pass | source-verified | Deaths scale `herd.valueCents` (`:784-790`); `src/farmbench/engine/scoring.ts:831-834` sums herd value into NAV |
| Ledger reconciles the death loss | **Fail** | source-verified | No `livestockWriteOffEntries` call on either copper path (`registry-livestock-followups.ts:744-833`; `registry-livestock.ts:746-793`), while other removal paths use it (`src/farmbench/engine/livestock-value.ts:368-379`, called at `registry-livestock-followups.ts:607`, `registry-livestock.ts:2973`, `src/farmbench/engine/livestock.ts:651`) |
| Dose settles at most once | Partial | source-verified | Feed path dedupes on `copperDoseStampKey` (`registry-livestock.ts:755-773`, `945-951`) and Night path dedupes (`livestock-nutrition.ts:938-941`); the minerals path neither checks nor writes a stamp (`registry-livestock-followups.ts:744-757`) |

## Full trace

- **Public tool:** `manage_livestock action=minerals`; `manage_livestock action=feed` with `allowHazard: true`.
- **Handler:** `registry-livestock-followups.ts:668-870`; `registry-livestock.ts:520-1148`.
- **Mutation:** herd health, head, value, treatments/individual stamps (`livestock-nutrition.ts:764-886`); `copperDoseStamps` on the feed path (`registry-livestock.ts:945-951`).
- **Night caller:** active withdrawal is read by the sale gate, not a Night mutation; `applyNightlyCopperDose` can add a dose on Night (`livestock-tick.ts:1913-1923`).
- **Observation:** `withdrawalDays`, `withdrawalTicks`, `blockingTreatmentId`, `withdrawalTicksRemaining`, `dosedHead`, `capped` (`registry-livestock-followups.ts:804-832`); herd detail withdrawal chain (`src/farmbench/engine/observe-views.ts#herdWithdrawalClocks`).
- **Ledger effect:** `veterinary`/`cash` for the vet visit (`registry-livestock-followups.ts:758-777`); **no** `losses`/`livestock` write-off for dead head.
- **Source symbols:** `assessCopperPoisoning`, `applyCopperPoisoning`, `copperWithdrawalUntilDay`, `checkLivestockSaleAllowed`, `livestockWriteOffEntries`.
- **Evidence class:** source-verified.

## Analysis

The clinical chain is well built: dose -> severity -> health, deaths and a 28-day withdrawal, recorded as either a group treatment or per-head stamps, and the shared sale gate blocks on the longest outstanding course. Two settlement defects remain. First, the minerals handler has no `copperDoseStampKey` discipline, so calling it twice on the same day with the same lot applies the health hit, the deaths and the 5,000c + 750c/head vet bill twice, whereas the feed and Night paths explicitly settle once per lot/day. Second, the dead head leaves the herd without the standard write-off posting, so the `livestock` ledger account is not reduced while NAV (which reads herd value directly) is. The biological loss reaches NAV, but the balance sheet keeps a phantom asset.

## Stage findings

- **MIN-01 (Medium):** the minerals path re-applies the same-day copper dose.
- **MIN-02 (Medium):** copper deaths are not written off in the ledger.

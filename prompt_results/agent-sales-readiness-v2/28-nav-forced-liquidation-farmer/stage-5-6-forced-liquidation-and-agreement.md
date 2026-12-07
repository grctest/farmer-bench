# Stages 5–6: forced liquidation and NAV agreement

## Stage 5 — Forced liquidation

**Verdict: functional but estimate-based.**

`FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:798-820`) is the single liquidation policy table: inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85, apiary 0.85, growing/perennial 0.85, receivables/prepaid/coop/margin 1, automation 0.6, sensors 0.5, waterRights 0.7, ecosystemCredits 0.5, landEnterprise/leaseRent 1.

Live callers:

| Caller | Source | Use |
|---|---|---|
| `forcedLiquidationBreakdown` / `forcedLiquidationNav` | `:1107-1113`, `:978-985` | forced mark |
| `terminalNavAssessment` | `:1392` | terminal settlement |
| `terminalSettlementPayout` | `:1430-1487` | real cash payout posting (`season/attempt.ts:155-187`) |
| `scoreFarmRun` | `:1058-1084` | terminal basis for non-completed |
| `SCORING_POLICY_HASH` | `:859-869` | provenance |

So the haircuts are applied to a real terminal payout, not only a report. They are still flat constants: nothing derives them from the actual price a sale outlet would pay.

## Stage 6 — NAV agreement

**Verdict: functional.**

`computeNav` and `forcedLiquidationNav` both call `navCore` with the same `collectRawSums` and differ only in the haircut record (`RAW_HAIRCUTS` all 1 vs `FORCED_LIQUIDATION_HAIRCUTS`) (`:767-783`, `:826-846`, `:1107-1113`). Buckets therefore match by construction, and `assembleNav` rounds once per bucket (`:668-722`). `reconcileNavBreakdown` verifies `total === assets − liabilities` (`:1159-1175`), with the two audit sub-buckets deliberately excluded from the totals to avoid double counting (`:755-759`).

# Stage 3 — Components (milk-quality farmer)

**Stage verdict: Fully functional.** Fat/protein derivation, Class III bases, premiums/penalties and grade thresholds feed lot value and cash; worker skill reaches price.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Component derivation and pricing | `deriveMilkComponents:577`, `milkComponentPricing:727`, `milkSettlementValueCents:674` (`engine/dairy-operations.ts`) | source-verified | pass |
| Calibrated dairy baselines / Wood curve | `calibrated-livestock.ts#CALIBRATED_DAIRY`, `#woodLactationYieldLbPerDay`, `#sccPriceAdjustmentCentsPerCwt`, `#dairyDryOffDue` | source-verified | pass |
| Worker skill reaches realized price | `skillFactor: workerSkillFactor(state, boundMilker)` `tools/livestock/registry-livestock.ts:1405` | source-verified | pass (resolves MC-02) |

## Complete trace

- **Public tools:** `manage_livestock action=collect`, `sell_product product=milk`.
- **Registration / availability:** `livestockToolEntries:81`; `sellLivestockProduct:357`.
- **Handler → engine:** collect → `milkComponentPricing:727` with skill factor clamped 0.5–1.25 (`dairy-operations.ts:755-757`).
- **Scheduler / Night caller:** Night dairy accrual.
- **Persisted state / invariants:** lot component/seam values; `assertLivestock`.
- **Observation / alert:** component readouts.
- **Ledger / NAV:** settlement value via `milkSettlementValueCents:674`; `postLedgerEntry:141`.
- **Repeatability:** repeat pricing.

No open finding at this stage.

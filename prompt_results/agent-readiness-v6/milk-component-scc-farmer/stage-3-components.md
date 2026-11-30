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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.

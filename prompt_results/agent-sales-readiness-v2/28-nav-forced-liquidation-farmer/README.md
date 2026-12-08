# NAV forced-liquidation farmer audit

**Entity:** NAV book buckets, forced-liquidation haircuts and realized sale value.
**Lens:** book value buckets and bankruptcy haircuts must agree with what sales actually realize.
**Fixed evidence setup:** seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.**

> original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). The single NAV fold and the live haircut consumers re-derive exactly as reported; the enhancement pass added two Low findings on buckets that escape the haircut table.

### Enhancement pass

Re-verified against current `src/farmbench` (no runtime probe): 4 confirmed (F-28-1..F-28-4), 0 corrected, 0 invalidated, 2 new (NEW-01, NEW-02). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** the suspected seam is **not disconnected**. `computeNav` and `forcedLiquidationNav` both fold the same `collectRawSums` through one `navCore`, differing only by the haircut table (`src/farmbench/engine/scoring.ts:767-783`, `:1107-1113`). `FORCED_LIQUIDATION_HAIRCUTS` has live callers: `forcedLiquidationBreakdown` → `forcedLiquidationNav`/`terminalNavAssessment`, `scoreFarmRun`, and `SCORING_POLICY_HASH` (`:798-869`, `:1082-1084`, `:1392`, `:1430-1487`). The haircut table is applied to a real terminal cash payout through `terminalSettlementPayout` → `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:155-187`). `RANKABLE_OUTCOMES = {'completed','bankrupt'}` (`src/farmbench/runner/rankability.ts:12`) is consumed by `isRankable`/`leastLossRanking`.
- **Economic result:** the haircuts are **flat policy constants**, not derived from what the sale outlets actually pay. Sale paths price from market/resale values while the forced basis applies fixed factors (inventory 0.85, machinery 0.75, structures 0.5, land 0.9, ...). So the bankruptcy mark can disagree with realized proceeds by construction. `growingCropValueCents`/`perennialStandValueCents` enter NAV but have no direct sale path; they realize only through later harvest.

## Documents

| File | Content |
|---|---|
| [stage-1-2-orientation-and-raw-buckets.md](./stage-1-2-orientation-and-raw-buckets.md) | Stages 1–2: observation, `collectRawSums` |
| [stage-3-4-growing-perennial-and-ecosystem.md](./stage-3-4-growing-perennial-and-ecosystem.md) | Stages 3–4: growing/perennial, ecosystem NAV |
| [stage-5-6-forced-liquidation-and-agreement.md](./stage-5-6-forced-liquidation-and-agreement.md) | Stages 5–6: haircuts, `computeNav` vs forced |
| [stage-7-8-outcome-and-evidence.md](./stage-7-8-outcome-and-evidence.md) | Stages 7–8: `scoreFarmRun`, rankability, evidence |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, limits, queries |

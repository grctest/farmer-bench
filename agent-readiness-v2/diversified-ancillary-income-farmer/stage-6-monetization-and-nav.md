# Stage 6 — Monetization and NAV

This stage asks whether every diversified revenue path actually posts cash and whether created structures are valued and haircut correctly. Cash posting and structure valuation work; the gaps are the unpriced decommission liability, fixed-value structures and the absence of diversified items from the observation.

## Intended behavior

`lat.md/finance.md#Finance and capital#Ledger` requires every money movement to be a balanced posting against a fixed chart of accounts; `lat.md/finance.md#Finance and capital#Night settlement` fixes the nightly order. `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` says NAV is the single source of truth and always carries holding plus forced-liquidation bases; `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` says energy/digester structures feed NAV and haircuts.

## What works now

- **Every diversified revenue path posts cash through the ledger:**
  - Agritourism: gross to `other_income`, labour to `custom_work`, cash recomputed (`src/farmbench/engine/diversified-enterprises.ts:208-233, 249-258`).
  - Energy settlement: `cash` debit / `other_income` credit (`:372-395`).
  - Biogas settlement: same pattern (`:477-503`).
  - Ancillary custom work: net cash debit/credit plus expense debits and `custom_work` credit (`src/farmbench/tools/registry/finance.ts:1659-1735`). None is notice-only.
- **Structures are included in NAV and forced-liquidation haircuts.** `collectRawSums` sums `state.structures[*].resaleValueCents` (`src/farmbench/engine/scoring.ts:112-117`); `assembleNav` applies the per-bucket haircut and `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`scoring.ts:249-252`). The seed-1 NAV breakdown probe reported `structures: 6,500,000¢`.
- **NAV breakdown reconciles** through `computeNav`/`computeDetailedNav` and the reconciliation helpers (`scoring.ts:229-234, 374-402`), so added structures do not break parts-sum-to-whole.
- `get_nav_breakdown` exposes the components to the agent; the full-year probe ended at 32,927,250¢ NAV with 15,453,250¢ cash.

## What is broken or missing now

- **DA-4 (residual, still open): decommission liability is not a NAV liability.** The 10%-of-capital `decommissionLiabilityCents` is stored on the `EnergySite` (`diversified-enterprises.ts:305-315`) and only range-checked (`src/farmbench/engine/state/invariants-extra.ts:180-213`); it is never posted to `accounts_payable` nor included in `outstandingObligationsCents` (`scoring.ts:494-507` — only `state.obligations`, `accounts_payable`, `taxes_payable` and mortgages). `lat.md/enterprise-economics.md` calls it "decommissioning liability", so a reader reasonably expects it to reduce NAV.
- **Structures do not depreciate against revenue.** New energy/digester structures use a fixed 60% resale and `condition: 100` (`diversified-enterprises.ts:331-341, 447-456`), while `computeNav` values them only from `resaleValueCents` (`scoring.ts:112-117`) and machinery uses `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:129-131`). This overstates terminal value for capital entries whose payback already exceeds the attempt length.
- **No diversified section in observation or NAV narrative.** `buildObservation` has `opportunities` (four slots), `deadlines` and `cashFlow` but no `enterpriseIncome`/`structuresAdded` line (`src/farmbench/engine/observe.ts:353-430, 834-864`). The agent must call `get_enterprise_status` and `get_nav_breakdown` separately to connect enterprise actions to NAV effects.
- **No legal-claim posting for late custom work** (DA-5): lateness books reputation only (`finance.ts:1756-1769`), so NAV never reflects a promised-work liability.

## Exact fixes

1. Post `decommissionLiabilityCents` as a scheduled `accounts_payable` obligation (or add a diversified-specific bucket in `outstandingObligationsCents`, `scoring.ts:494-507`) so it appears in `get_upcoming_obligations` and reduces both NAV bases.
2. Value energy/digester structures with a condition-adjusted resale (reuse `resaleValueAtCondition`, `machinery.ts:129-131`) rather than a fixed 60%.
3. Add a `diversifiedIncome`/`enterpriseStructures` field to `buildObservation` (`observe.ts:353-430, 834-864`) so the agent sees enterprise NAV effects without extra rounds.
4. Post `customWorkLateLiabilityCents` as an `accounts_payable` claim when `daysLate > 0` (stage 5 fix).

**Evidence:** seed-1 conversion/settlement/NAV probes; `diversified-enterprises.ts:208-233, 305-315, 331-341, 372-395, 447-503`; `scoring.ts:112-117, 229-234, 249-252, 494-507`; `observe.ts:353-430`. See [findings-and-fixes.md](findings-and-fixes.md) DA-4, DA-5, DA-9.

# Stage 6 - NAV agreement

Question: confirm `computeNav` and `forcedLiquidationNav` use consistent buckets and haircuts.

## Evidence chain

- Both call `navCore(state, haircuts, pricers, openingState)` (`scoring.ts:1053-1069, 1271-1277, 1399-1405`), which is `assembleNav(collectRawSums(...), haircuts)`. The only difference is the haircut table (`RAW_HAIRCUTS` all-ones at `:1116-1138` vs `FORCED_LIQUIDATION_HAIRCUTS` at `:1084-1110`).
- The policy hash commits both tables and the outcome→basis rule (`SCORING_POLICY_HASH`, `:1151-1161`).
- Reconciliation: `reconcileNavBreakdown` checks `total === navAssetTotalCents - navLiabilityTotalCents` and that the ecosystem alias does not diverge (`:1453-1476`).

## What works

Bucket sets and pricers are identical between the two bases by construction; only the haircut table differs. This is a strong single-authority design, and the policy hash pins it.

## What is broken or missing

- **Scored NAV carries an NPC capacity adjustment that `computeNav`/`forcedLiquidationNav` do not.** `scoreFarmRun` computes `npcCapacityNavAdjustmentCents` and folds it into `environmentalQuality` of the opening and terminal marks (`scoring.ts:1279-1307, 1346-1371`), while `navFor` (`state/nav.ts:33-41`), `computeDetailedNav` (`scoring.ts:1950-1965`) and the raw `computeNav` do not. The published NAV readout therefore differs from the NAV that is scored whenever a competitor arena has elevator capacity.
- `navAssetTotalCents` excludes the audit alias fields by design, but also excludes `landEnterpriseReceivable` while the `NavBreakdown` schema lists it; a consumer that sums the schema fields manually gets a different total than `reconcileNavBreakdown` (which uses the helper).
- `weanedHeadPremium` is a separate asset field priced into `livestock` with the livestock haircut, but `navAssetTotalCents` adds it after `apiary` (`:1416`); the ordering is fine, the naming is not obvious.

## Agent impact

An agent comparing the observation NAV with the leaderboard NAV can see a discrepancy it cannot explain.

## Fix

- Export one `scoredNav(state, outcome)` that applies the NPC adjustment, and use it in `navFor`, `computeDetailedNav` and observation.
- Document in the schema comment that `landEnterpriseReceivable` is already inside cash (or remove it from the asset sum schema).

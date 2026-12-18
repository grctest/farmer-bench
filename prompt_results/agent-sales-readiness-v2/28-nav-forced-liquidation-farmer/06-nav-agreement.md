# Stage 6 — NAV agreement

**Question:** do `computeNav` and `forcedLiquidationNav` use consistent buckets and haircuts?

**Status: PARTIAL.** They are structurally consistent — the same fold, the same bucket sums, the same
pricers, differing only by the haircut table — and both reconcile. But the published haircut table
does not describe the math that is actually applied, and `scoreFarmRun` makes each basis' NPC
adjustment depend on the *other* basis' total.

## What the design says

- `lat.md/scoring.md`: `computeNav` reports the holding mark while `forcedLiquidationNav` applies
  `FORCED_LIQUIDATION_HAIRCUTS`; `reconcileNavBreakdown` and `assertNavBreakdownReconciles` keep the
  parts summing to the whole; `NAV_BUCKET_BASES` labels each bucket's valuation basis.
- `lat.md/design-decisions.md`: “Anything that can reach a hash has a fixed, explicit order”; a policy
  edit invalidates provenance through `SCORING_POLICY_HASH`.

## What the code does

- `scoring.ts#navCore(state, haircuts)` = `assembleNav(collectRawSums(state, pricers, openingState), haircuts)`.
  `#computeNav` passes `RAW_HAIRCUTS` (all 1); `#forcedLiquidationBreakdown` passes
  `FORCED_LIQUIDATION_HAIRCUTS`. Same bucket keys, same sums, same pricers.
- `#assembleNav` rounds once per bucket; `#reconcileNavBreakdown` recomputes
  `navAssetTotalCents − navLiabilityTotalCents` and compares it with `total`; the alias check refuses
  a divergent `ecosystemCredits`/`ecosystemCreditsNavCents` pair.
- `runner/results.ts#NavBreakdownSchema` validates both bases (`DualBasisNavSchema`) with
  `additionalProperties: false`, and `#validateRunResultRecord` calls
  `assertNavBreakdownReconciles` on opening and terminal.
- `#navBasisLabels` copies `NAV_BUCKET_BASES` into every reconciliation row, so the basis labels are
  published for both marks.

I confirmed agreement structurally: no bucket appears in one fold and not the other, the pricers are
the same object, and both totals reconcile.

## What works

- One fold, one rounding point, one set of pricers; a haircut edit is a one-table edit.
- Both marks are always carried at opening and terminal (`openingBases`/`terminalBases`), and the
  leaderboard can request either basis.
- `SCORING_POLICY_HASH` includes both the forced and holding tables, the outcome→basis rule and the
  quality-basis constants.
- `get_nav_breakdown` publishes the holding and forced sections with reconciliation and basis labels.

## What is broken or missing for an AI agent

1. **The haircut table is not the whole story** (`F18`). `assembleNav` special-cases
   `environmentalQuality` and `certification`: positive quality components are zeroed in the forced
   basis, negative ones are kept at 100%, and a structure-condition rebate is added back. On seed 1
   the effective environmental-quality retained share is ~0.505 although
   `FORCED_LIQUIDATION_HAIRCUTS.environmentalQuality` is **0**. An agent or analyst reading the table
   cannot predict the forced NAV.
2. **Some table entries have no effect** (`F18`). `landEnterprise` and `leaseRent` are memo buckets
   excluded from `total`; `ecosystemCreditsNavCents` is an alias never read by `assembleNav`.
3. **`scoreFarmRun` cross-contaminates the bases** (`F17`). `#npcCapacityNavAdjustmentCents` is
   computed from `terminalBasis.total` (holding when completed, forced when bankrupt) and then
   `#withNpcCapacityAdjustment` applies it to **both** `terminalBases.holding` and
   `terminalBases.forced`. The two published bases are therefore not independent marks.
4. **The same state can score differently by caller.** `computeNav(state)` with no `openingState`
   prices herd condition at zero (`zone-observability.ts#livestockNavValueCents` returns raw value);
   `scoreFarmRun` passes the true opening and includes a herd-condition delta. The observation and
   the snapshot use the former, the attempt score the latter.
5. **The observation publishes only one unlabeled number** (`F16`). The agreement between bases exists
   in `get_nav_breakdown`, not where the agent looks every round.
6. **`get_nav_breakdown.components` omits audit sub-buckets** (`F18`): `certificationNavCents`,
   `infrastructureAssetNavCents`, `manureFacilityNavCents` and `complianceLiabilityNavCents` are
   labelled in `reconciliation.basisLabels` but their values are not in `navComponents`.
7. **Doc drift:** `lat.md/scoring.md` says the opening fleet's recorded resale is un-haircut and the
   live quote is lower by 12,670,000c on seed `nav-probe`. On seed 1 I measured
   `machineSaleQuoteCents === resaleValueCents` for every opening machine (both total 5,130,000), so
   that claimed split no longer holds in this checkout.

## How to fix

- Make the haircut table exhaustive and literal, or publish an `effectiveForcedFactor` per bucket beside
  the nominal one and explain the special cases.
- Remove or apply the memo-only table entries; drop the ecosystem alias entry.
- Compute the NPC adjustment separately per basis from that basis' own total.
- Give `computeNav` an explicit `openingState` where a season-relative mark is intended, and use the
  same call for observation and scoring.
- Add the missing audit buckets to `navComponents`.
- Refresh the machinery claim in `lat.md/scoring.md` or restore the split.

## Evidence

- source-verified: `scoring.ts#navCore`, `#assembleNav`, `#computeNav`, `#forcedLiquidationBreakdown`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles`, `#NAV_BUCKET_BASES`, `#navBasisLabels`, `#npcCapacityNavAdjustmentCents`, `#withNpcCapacityAdjustment`, `#scoreFarmRun`; `runner/results.ts#NavBreakdownSchema`, `#DualBasisNavSchema`, `#validateRunResultRecord`; `tools/registry/observability.ts#navComponents`, `#getNavBreakdown`; `engine/zone-observability.ts#livestockNavValueCents`.
- runtime-probed (seed 1): holding 22,511,000 / forced 17,592,600; environmentalQuality effective share ~0.505 vs declared 0; machine sale quote = resale 5,130,000.

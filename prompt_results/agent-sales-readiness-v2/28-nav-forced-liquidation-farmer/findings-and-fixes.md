# Findings and fixes — NAV and forced liquidation

Verdict **NOT AGENT-READY for this lens**. The shared NAV fold is sound and both bases always
reconcile, but the forced-liquidation mark is a policy table over book sums rather than an outlet
value, its terminal payout is never settled or ranked, and the ranking surfaces disagree about which
basis they use.

Severity: **High** = blocks, mints or misstates value on the main path; **Medium** = reachable but
wrong, unobservable or inconsistent; **Low** = provenance/ergonomics/dead code.

---

## F1 [High] Terminal forced-liquidation payout is never posted, scored or sealed

- **Where:** `src/farmbench/season/attempt.ts#terminalSettlementPosting`,
  `#executeAttemptInner`; `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS`,
  `#attemptContentHash`.
- **Why:** `terminalSettlementPosting` returns `{ settlement, ledgerEntries, cashAfterCents }`, but
  `executeAttemptInner` only attaches it to the manifest after `scoreFarmRun` has already set
  `navCents = score.terminal.total`. No caller consumes the ledger entries or the resulting cash
  (grep across `src/` finds only the definition, the manifest write and public re-exports).
  `terminalSettlement` is also absent from `SCORED_ATTEMPT_FIELDS`, so the content hash does not
  cover it.
- **Observed:** a bankrupt attempt is ranked on `forcedLiquidationNav` (a book mark), not on the
  `payoutCents` that `terminalSettlementPayout` computes after insolvency recovery, clawback and
  accrued liabilities. The computed payout has no cash, score or seal effect.
- **Fix:** either apply `ledgerEntries` to the terminal state before scoring (and fold the cash into
  the published terminal NAV), or rank bankrupt attempts by `settlement.payoutCents`. Add
  `terminalSettlement` to `SCORED_ATTEMPT_FIELDS`. If it is deliberately evidence-only, delete the
  unused ledger legs and say so in `lat.md/scoring.md`.
- **Evidence:** source-verified.

## F2 [High] Ranking surfaces disagree on holding vs forced basis

- **Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` (terminal basis =
  `completed ? holding : forced`); `src/farmbench/season/attempt.ts#executeAttemptInner`
  (`navCents = score.terminal.total`); `src/farmbench/season/reports.ts#buildSeasonLeaderboard`
  (forced); `src/farmbench/season/orchestration.ts#medianNavByModel` (forced); 
  `src/farmbench/runner/results.ts#exportLeaderboard` → `#buildLeaderboard` (no basis → `terminal`);
  `src/farmbench/season/pilot.ts#pilotAttemptsFromManifests` (uses `manifest.navCents`);
  `src/farmbench/runner/rankability.ts#leastLossRanking` (uses `attempt.navCents` against
  `openingNavCents`).
- **Why:** the same attempt has two terminal numbers. Two surfaces rank forced, three rank the
  mixed `navCents` (holding for completed, forced for bankrupt), and `leastLossRanking` subtracts a
  holding opening from a basis-dependent terminal.
- **Observed:** a completed attempt and a bankrupt attempt are compared on different marks in
  `exportLeaderboard`, `evaluatePilot` and `leastLossRanking`, while `buildSeasonLeaderboard` and
  `medianNavByModel` compare them on forced. `buildSeasonReport` carries both at once: its
  `leaderboard` is forced, its `leastLoss` ranking is mixed.
- **Fix:** make `navCents` carry one basis for every attempt (forced, matching the documented
  leaderboard default), or persist `navCentsByBasis` and force every consumer to select. Fix
  `leastLossRanking` and `pilotAttemptsFromManifests` to read `terminalBases.forced`.
- **Evidence:** source-verified.

## F3 [High] The result schema rejects `serviceCreditCents`, a field `scoreFarmRun` returns

- **Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` (spreads `serviceCreditCents` when
  `soilServiceCreditCents(terminalState.ledger) > 0`); `src/farmbench/runner/results.ts`
  `FarmScoreBreakdownSchema` (`additionalProperties: false`, no such property);
  `#validateRunResultRecord` (Ajv) called by `#createRunResultRecord`, `#buildLeaderboard`,
  persistence and the managed-run finish path.
- **Why:** a run that terminates a cover mix and banks the soil-service credit produces a score
  object the schema rejects, so its result card cannot be created, validated, persisted or
  leaderboarded.
- **Observed:** `serviceCreditCents` is the only `FarmScoreBreakdown` field missing from the schema;
  every other field (including both dual-basis sections and stewardship) is declared.
- **Fix:** add `serviceCreditCents: Type.Optional(MoneySchema)` to `FarmScoreBreakdownSchema` (and
  to any persisted-score parser), plus a round-trip test of a score carrying it.
- **Evidence:** source-verified.

## F4 [High] Forced haircuts do not agree with what live outlets realize

- **Where:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#assembleNav`;
  outlets `tools/registry/structures.ts#structuresToolEntries`,
  `tools/registry/machinery-auction.ts#settle_machine_auction`, `engine/machinery.ts#auctionSettlement`,
  `tools/registry/markets.ts`/`engine/markets.ts#sellSpotLot`,
  `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/perennial-blocks.ts#removeBlock`,
  `engine/automation-assets.ts#sellAutomationAsset`, `engine/coop.ts#coopEquityValueCents`,
  `#coopDeparture`.
- **Why:** the table is applied to book bucket sums in `assembleNav`, never to an outlet quote. It is
  a policy assumption, so it can be too high or too low for any bucket.
- **Observed (seed 1, canonical opening):**
  - total holding 22,511,000 vs forced 17,592,600 (gap 4,918,400);
  - structures forced 4,996,191 vs `sell_structure` net 6,215,000 on the saleable 6,500,000 (plus
    3,492,382 of infrastructure/manure with no outlet);
  - machinery forced 3,847,500 vs 5,130,000 NAV/primary quote vs 9,451,950 auction net;
  - inventory forced 261,800 while all four opening lots are `UNSELLABLE_CROP` at the spot outlet
    (neighbour trade can move catalog products at a standing-adjusted catalog price, but nothing
    derives the 0.85 factor from it);
  - coop equity 85% in NAV vs 100% forfeited on the only exit (`leave_coop`);
  - environmental quality declared haircut 0 but effective retained share ~0.505.
- **Fix:** derive each forced bucket from the same engine function its outlet uses, and publish
  `outlet`/`no_outlet` beside the factor. Set no-outlet buckets to 0 (or an explicitly labelled policy
  assumption that is excluded from ranking). Calibrate the table against realized outlet prices.
- **Evidence:** runtime-probed (seed 1) plus source-verified outlet chains.

## F5 [High] `buildObservation` crashes on a held flower bunch lot

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` →
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` →
  `src/farmbench/engine/markets.ts#spotQuoteForLot` →
  `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`.
- **Why:** `buildSalesObservationSlices` calls `spotQuoteForLot(state, lot.id)` with the default
  `allowOrnamental = false`. For an ornamental flower lot, `bushelOnlyLotBlock` returns
  `NON_BUSHEL_LOT` and `spotQuoteForLot` throws a `ToolInputError`. There is no try/catch around the
  sales view in `buildObservation`.
- **Observed:** once the first flower bunch lot is in `state.inventory` (and lands in the first four
  saleable rows), the next observation throws instead of surfacing the lot; the flower enterprise is
  a shipped, reachable feature.
- **Fix:** handle ornamental lots in the sales slice (pass `allowOrnamental: true` for a flower
  quote, or skip them with a flower-specific `enablingTool`), and never let a display slice throw.
- **Evidence:** source-verified.

## F6 [Medium] Machine auction and direct machine sale price the same asset very differently

- **Where:** `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (uses
  `engine/machinery.ts#fullConditionValueCents` × condition × hours × age × noise through
  `#auctionRealisedGrossCents`); `tools/registry/machinery.ts` `sell_machine` (uses
  `machinery.ts#machineSaleQuoteCents` = `#realisticResaleValueCents`).
- **Why:** two live outlets use two different book bases for the same machine. One of them must be
  wrong, and NAV follows the direct-sale quote (`machinery.machines[].resaleValueCents`).
- **Observed (seed 1):** machinery NAV 5,130,000 = direct-sale quotes; auction net **9,451,950**
  (no reserve). The committed `machinery_resale_auction` mechanic scenario reports **−906,831c** NAV
  profit, the opposite sign. The auction/NAV gap is not a haircut; it changes sign by fleet.
- **Fix:** use one book basis for both outlets (`machineSaleQuoteCents` or
  `machineBookValueCents`), and expose the auction's expected value in the observation so the agent
  can compare.
- **Evidence:** runtime-probed (seed 1) plus committed-artifact (`docs/reference/scripted-year-baseline.json`).

## F7 [Medium] Water-right purchases are carried at a token residual, not cost

- **Where:** `src/farmbench/tools/registry/water.ts` `buy_water_right` (cost
  `annual_limit_ml × 2,500 × years + max_flow_lpm × 100 × years + acres × 1,000`, posted `land`/cash);
  `src/farmbench/engine/scoring.ts#collectRawSums` → `#waterRightCapitalCents`
  (`acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` = 1,000).
- **Why:** the purchase price is not carried in any NAV bucket (the `land` ledger debit is not read by
  `landMarketValueCents`), and there is no water-right sale tool. A 40-acre, 100 ML, 500 LPM right
  costs 340,000c and carries 40,000c (28,000c forced).
- **Fix:** carry the right at its purchase basis or a bounded market quote, and add a transfer/sale
  outlet; otherwise post the purchase as an expense rather than an asset.
- **Evidence:** source-verified.

## F8 [Medium] Ecosystem credit NAV double-deducts the paid fee and ignores the 2× clawback

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` subtracts
  `registryFeeCents`; `tools/registry/advanced-systems.ts#settleEcosystemTool` pays the full
  `#ecosystemSettlementCents`; enrollment already posts the fee to cash;
  `#ecosystemPermanenceClawback` can return `paid × 2`; `#ecosystemPendingClawbackCents` is read-only
  and not in NAV.
- **Why:** NAV charges the fee twice (cash plus credit deduction) until settlement, then gains it
  back; the contingent clawback is uncarried. Holding NAV, forced NAV (0.5) and settlement (1.0) are
  three different numbers for the same record.
- **Fix:** stop subtracting a paid fee; add a signed pending-clawback bucket or document its
  exclusion; use one pricing authority for NAV and settlement; calibrate the 0.5 haircut to the
  one-year settlement path.
- **Evidence:** source-verified.

## F9 [Medium] Deferred-sale clawback and the 14-day liquidation window are dead branches

- **Where:** `src/farmbench/engine/scoring.ts#deferredSaleClawbackCents`,
  `#terminalNavAssessment`, `#terminalSettlementPayout`, `#liquidationWindowOpen`;
  `src/farmbench/season/attempt.ts#terminalSettlementPosting` (no `liquidationDay` or
  `deferredSaleExposureCents`); `tools/registry/finance.ts#get_insolvency_status` (no
  `liquidationDay`).
- **Why:** `deferredSaleExposureCents` has no producer (always 0), and `liquidationDay` is always
  `undefined`, so `settled` is always true. The published 20% settlement-risk discount and the
  “outside the final window settles nothing” rule never affect a real payout.
- **Fix:** derive deferred exposure from open deferred-pay contracts/receivables and pass the real
  liquidation day, or delete both parameters and state that settlement is in place.
- **Evidence:** source-verified.

## F10 [Medium] `accruedLiabilitiesCents` double-charges a full year of term-loan interest

- **Where:** `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents`
  (`balanceCents × annualInterestBps / 10_000`);
  `src/farmbench/engine/finance.ts#accrueTermLoanInterest` already capitalizes daily interest into
  `loan.balanceCents`, which `scoring.ts#collectRawSums` carries as `termLoanDebt`.
- **Why:** the balance already includes accrued interest, so the settlement deducts roughly one more
  year of interest. For an 8% loan that is an 8% understatement of payout.
- **Fix:** use the actual `accrued_interest` ledger balance (zero for capitalized term loans) or drop
  the deduction; if a future-liquidation horizon is intended, pass days and prorate.
- **Evidence:** source-verified.

## F11 [Medium] `insolvencyRecovery` omits structures, apiary and weaned-head premium

- **Where:** `src/farmbench/engine/scoring.ts#terminalSettlementPayout` builds `recoveriesCents` with
  only `cash`, `equipment`, `land`, `livestock`, `inventory`;
  `src/farmbench/engine/fsa.ts#insolvencyRecovery` walks exactly those keys.
- **Why:** `structures` (9,992,382 on seed 1), `apiary` and `weanedHeadPremium` are in
  `navAssetTotalCents` but not in any recovery category, so `recoveredCents`, `dischargedCents`,
  `remainingDebtCents` and the published liquidation order are wrong (the payout is often masked by
  the residual calculation).
- **Fix:** map every `NavBreakdown` asset into exactly one recovery category and assert the mapping
  sums to `navAssetTotalCents`.
- **Evidence:** source-verified.

## F12 [Medium] A paid MMP filing fee is carried as a NAV liability for five years

- **Where:** `src/farmbench/tools/registry/compliance.ts` (posts `professional_fees`/`cash` and stores
  `feeCents` with `recordsRetainedThroughYearIndex = yearIndex + MMP_RECORD_RETENTION_YEARS`);
  `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents` (adds the same fee
  to obligations while the stamp holds).
- **Why:** the cash is gone; the retained liability double-charges it. Record retention is not an
  unpaid obligation.
- **Fix:** do not count a paid fee as a liability; if record-retention cost is intended, post a
  separate bounded cost.
- **Evidence:** source-verified.

## F13 [Medium] Weaned-head premium is a NAV asset guaranteed to be written off on sale

- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` adds
  `livestock-value.ts#totalWeanedHeadPremiumCents`; `tools/livestock/registry-livestock-sales.ts
  #sellLivestockProduct` adds `#weanedPremiumCentsFromLot` to `bookValueCents` but computes
  `revenueCents` from the catalog quote; `livestock-value.ts#livestockSaleBookValueEntries` books the
  excess as a loss.
- **Why:** the premium is counted as an asset but never paid at the only outlet that can consume it.
- **Fix:** include the premium in the payable when the weaned lot sells, or stop counting it.
- **Evidence:** source-verified.

## F14 [Medium] Bankruptcy blocks the sale tool the forced-window deadline names

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (`forcedWindowDeadline.enablingTool =
  'sell_spot'`); `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (blocks every
  non-read-only tool once terminated); `src/farmbench/runner/dispatcher.ts#invokeToolCore`;
  `src/farmbench/engine/facade.ts#endPhase` (returns a bankrupt run unticked).
- **Why:** after bankruptcy the agent can neither sell nor advance the clock. The advertised “last
  lawful sale window” is only usable before the gate closes.
- **Fix:** keep sale/liquidation tools callable in bankruptcy (or add a liquidation phase), or point
  the deadline at `get_insolvency_status` and emit it earlier.
- **Evidence:** source-verified.

## F15 [Medium] The insolvency counter and debt-to-NAV covenant use holding NAV

- **Where:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight`:
  `insolventDays = computeNav(next).total < 0 ? … : 0` and
  `checkLenderCovenants(checked, clock, computeNav(checked).total)`.
- **Why:** `lat.md/glossary.md` calls the forced basis “the authority used for insolvency and NAV
  comparisons”. A farm whose forced NAV is negative but holding NAV positive never accrues
  insolvent days and passes the covenant; the forced mark is only shown after another failure.
- **Fix:** use `forcedLiquidationNav` (or `min(holding, forced)`) for the insolvency counter and the
  debt-to-NAV covenant, or correct the glossary if holding is intentional.
- **Evidence:** source-verified.

## F16 [Medium] Observation NAV has no basis, no rankability, and is not the scored NAV

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (`finance.navCents =
  terminalNavCents(...)`, no `navBasis`); `Observation.finance`; `engine/state/nav.ts#terminalNavCents`;
  `scoring.ts#scoreFarmRun` (`shared` branch).
- **Why:** an agent cannot tell holding from forced, cannot see rankability, and sees a number whose
  herd-condition component is zero because the state is scored against itself; the attempt score
  uses the true opening state.
- **Fix:** publish `{ navCents, navBasis, holdingNavCents, forcedNavCents }` and a compact
  `rankability` view; score the displayed number against the run's opening state.
- **Evidence:** source-verified.

## F17 [Low] `scoreFarmRun` cross-contaminates the two bases' NPC capacity adjustment

- **Where:** `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents`,
  `#withNpcCapacityAdjustment`, `#scoreFarmRun`.
- **Why:** `terminalAdjustment` is computed from `terminalBasis.total` (holding when completed,
  forced when bankrupt) and applied to both `terminalBases.holding` and `terminalBases.forced`. The
  two published bases are therefore not independent marks; bounded at 20 bps.
- **Fix:** compute each basis' adjustment from its own total.
- **Evidence:** source-verified.

## F18 [Low] Dead/ineffective NAV policy exports and observability omissions

- **Where:** `src/farmbench/engine/scoring.ts#pondStructureConditionCents` (public export only, no
  internal caller; pond structures are already priced by `structureWriteDownCents`),
  `#environmentalQualityCents` (no caller), `FORCED_LIQUIDATION_HAIRCUTS.landEnterprise`/`.leaseRent`
  (memo buckets excluded from `total`), `.ecosystemCreditsNavCents` (alias never read by
  `assembleNav`); `src/farmbench/tools/registry/observability.ts#navComponents` (omits
  `certificationNavCents`, `infrastructureAssetNavCents`, `manureFacilityNavCents`,
  `complianceLiabilityNavCents`).
- **Why:** published helpers and table entries imply behaviour that does not exist, and audit
  sub-bucket values are not readable from `get_nav_breakdown` even though their labels are.
- **Fix:** delete or wire the helpers; remove memo-only table entries; add the missing buckets to
  `navComponents`. Also refresh `lat.md/scoring.md`'s machinery-quote claim (measured equal on seed
  1, not a 12,670,000c split).
- **Evidence:** source-verified; runtime-probed (machine sale quote = NAV resale on seed 1).

---

## Verified working

- **source-verified** `computeNav` and `forcedLiquidationNav` share `navCore`/`collectRawSums`/
  `assembleNav` with identical bucket keys and pricers; only the haircut table differs.
- **source-verified** Both bases reconcile through `reconcileNavBreakdown`; `get_nav_breakdown`
  publishes holding and forced sections with per-bucket basis labels.
- **source-verified** Haircuts round once per bucket and `SCORING_POLICY_HASH` covers both tables.
- **source-verified** `RANKABLE_OUTCOMES` admits `completed` and `bankrupt`; bankruptcy overrides a
  caller-supplied `completed`; failure classes are excluded.
- **source-verified** Caller price args do not settle: `sell_spot` rejects them, `settle_elevator`
  echoes and ignores them, and the provider schema filters `REJECTED_PRICE_ARG_KEYS`.
- **source-verified** `settle_elevator` reconciles its ticket net against the cash actually posted
  and fails closed on a variance.
- **source-verified** Ecosystem credits are state-verified and settle to cash via a once-keyed
  ledger posting (tool and expiry paths).
- **source-verified** Buyer standing is one persisted authority consumed by priced outlets, with a
  structural blacklist block.
- **source-verified** Feed reserve, herd value and weaned premium are separate fields; a land
  mortgage is counted once; the audit sub-buckets are not added twice to the total.
- **runtime-probed** Seed 1 opening: holding 22,511,000, forced 17,592,600, gap 4,918,400; per-bucket
  outlet comparison in the README.
- **committed-artifact** `docs/reference/scripted-year-baseline.json`: three 365-day attempts, all
  completed and unprofitable, zero harvested crop lots; mechanic scenarios show single-step cash
  postings.

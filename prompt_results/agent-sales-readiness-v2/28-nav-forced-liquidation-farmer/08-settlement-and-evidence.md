# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

**Status: NOT READY.** The single-step sale settlements are real, and the ecosystem credit path is
real. The **forced-liquidation settlement is cosmetic**: its payout is computed and attached to the
manifest but never posted, never scored and not sealed. The only committed 365-day fixed-seed evidence
is three unprofitable completed years with zero harvested crop lots.

## What the design says

- `lat.md/scoring.md` (Optional NAV buckets and settlement posting): `terminalSettlementPosting` calls
  `terminalSettlementPayout` only on the forced-liquidation basis, “returning balanced ledger entries
  and the resulting cash”; holding attempts post nothing, leaving golden manifests unchanged.
- `lat.md/provenance-integrity.md` (Manifest and result sealing): `AttemptSettlementManifest` carries
  the optional terminal-settlement posting derived only on the forced basis.
- `lat.md/scoring.md` (Settlement trust boundaries): buyer standing is the single counterparty
  accessor; `removeHeadAndValue` is the single proportional head/value write-down.

## What the code does

- `src/farmbench/season/attempt.ts#terminalSettlementPosting` returns
  `{ settlement, ledgerEntries, cashAfterCents }` for the forced basis only.
  `#executeAttemptInner` computes it **after** `scoreFarmRun` and stores it as
  `terminalSettlement` on the manifest. Nothing consumes `ledgerEntries` or `cashAfterCents`
  (grep: only attempt.ts defines/writes them; the public exports and tests are readers).
- `season/manifests.ts#SCORED_ATTEMPT_FIELDS` does **not** include `terminalSettlement`, so
  `#attemptContentHash`/`#scoredAttemptCore` do not seal it.
- `#terminalSettlementPosting` calls `terminalSettlementPayout(state, config.liquidationDay, …)`.
  `executeAttemptInner` passes no config, so `liquidationDay` is `undefined`; `#liquidationWindowOpen`
  is then never consulted (`settled = true` in place). `get_insolvency_status` also omits the day.
- `deferredSaleExposureCents` is never supplied by any caller (default 0), so
  `#deferredSaleClawbackCents` is always 0 in the manifest.
- `#accruedLiabilitiesCents` = Σ `balanceCents × annualInterestBps / 10_000` (a full year of interest),
  while `finance.ts#accrueTermLoanInterest` already capitalizes daily interest into `balanceCents`.
- `#terminalSettlementPayout` maps recoveries for `insolvencyRecovery` as cash/margin, equipment
  (machinery+automation+sensors), land (+water rights), livestock, and inventory (+growing, perennial,
  receivables, prepaid, coop, ecosystem). `structures`, `apiary` and `weanedHeadPremium` are absent.
- `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` and
  `tools/registry/logistics.ts#settle_elevator` settle real cash with engine quotes and reject/echo
  caller prices; `engine/buyer-standing.ts#recordBuyerSale` moves standing at each sale.
- `marketing-contracts.ts#buyerDefaultKey` is read by deferred-pay settlement, but no public workflow
  writes the buyer-default marker (`lat.md/marketing-channels.md` says so explicitly).

## Committed 365-day evidence

`docs/reference/scripted-year-baseline.json`:

| Seed | Outcome | Opening NAV | Terminal NAV | Profit | Harvested crop lots |
|---|---|---:|---:|---:|---:|
| 1 | completed | 35,110,638 | 12,064,668 | −23,045,970 | 0 |
| 2 | completed | 35,110,638 | 7,602,436 | −27,508,202 | 0 |
| 3 | completed | 35,110,638 | 18,512,657 | −16,597,981 | 0 |

No committed 365-day artifact records a bankrupt attempt, a forced mark or a terminal payout. The
`28-nav-forced-liquidation-farmer` lens is a `machineLens` on machine resale value (SOUND vs WORN)
whose metric is `computeNav` (holding), not `forcedLiquidationNav`; its committed delta is +349,952c
on seed 3. It therefore provides no forced-liquidation counterfactual.

Single-step mechanic scenarios show real postings but no full-year transmission:
`pulse_grain_sale` +8,148c NAV with a 46,000c cash target; `grade_moisture_settlement` −6,296c;
`machinery_resale_auction` −906,831c; `energy_biogas_ecosystem_credits` +202,544c (three tools mixed).

## What works

- Individual sales settle cash and move inventory/standing: spot, elevator, direct, structure,
  machine, perennial fruit, automation and ecosystem credits all have posted ledger paths.
- Caller-supplied prices do not settle: `sell_spot` rejects price args with `INVALID_SALE`, and
  `settle_elevator` echoes `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in `ignoredArgs`
  while using the engine market price; its ticket reconciles to posted cash
  (`settlementCashReconciliation`).
- Buyer standing is a real persisted score consumed by priced outlets, with a structural blacklist
  block.
- Receivables from processing and deferred sales have collection paths (`settleDueCollections`,
  processing pickup).

## What is broken or missing for an AI agent

1. **The forced-liquidation payout never lands anywhere** (`F1`). No ledger entry, no cash, no score,
   no seal. The only liquidation number the agent is ranked on is the forced NAV.
2. **The liquidation-window and deferred-sale-risk policies are dead** (`F9`). `liquidationDay` is
   never supplied, and `deferredSaleExposureCents` is always 0.
3. **A full extra year of term-loan interest is deducted** (`F10`). The balance already contains
   capitalized interest, so the payout is understated by roughly `annualInterestBps` of principal.
4. **The insolvency recovery readout omits the largest asset class** (`F11`). `structures` was
   9,992,382 on seed 1 yet is not in any recovery category; `apiary` and `weanedHeadPremium` are also
   missing.
5. **The result schema rejects a real score field** (`F3`). `scoreFarmRun` returns `serviceCreditCents`
   when a cover-mix soil-service credit was posted; `FarmScoreBreakdownSchema` has
   `additionalProperties: false` and no such property, so `validateRunResultRecord` (Ajv) rejects the
   card. Any run banking that credit cannot be persisted or leaderboarded.
6. **Observation can crash before any decision** (`F5`). A held flower bunch lot makes
   `buildSalesObservationSlices` throw through `spotQuoteForLot` (`bushelOnlyLotBlock`).
7. **The observation's NAV is not the scored NAV** (`F16`). `terminalNavCents(state, outcome)` scores
   the state against itself, so the herd-condition delta is zero; the attempt score uses the real
   opening state.
8. **The buyer-default branch is unreachable.** No public workflow writes the marker, so a buyer
   nonpayment can never be observed or priced even though `BUYER_DEFAULT_HAIRCUT_PCT` and
   `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` exist.

## How to fix

- Apply `terminalSettlementPosting(...).ledgerEntries` to the terminal state before scoring (or rank
  bankrupt attempts on `payoutCents`), add `terminalSettlement` to `SCORED_ATTEMPT_FIELDS`, and pass a
  real `liquidationDay` and deferred exposure.
- Use the actual `accrued_interest` balance instead of `balance × annual rate`.
- Map every NAV asset into exactly one recovery category and assert the mapping sums to
  `navAssetTotalCents`.
- Add `serviceCreditCents: Type.Optional(MoneySchema)` to `FarmScoreBreakdownSchema` (and the
  persisted-score parser).
- Guard ornamental lots in `buildSalesObservationSlices`.
- Label the observation NAV with its basis and score it against the run's opening state.
- Add a writer for the buyer-default marker, or delete the dead pricing branch.

## Evidence

- source-verified: `season/attempt.ts#terminalSettlementPosting`, `#executeAttemptInner`; `season/manifests.ts#SCORED_ATTEMPT_FIELDS`, `#attemptContentHash`; `scoring.ts#terminalSettlementPayout`, `#terminalNavAssessment`, `#accruedLiabilitiesCents`, `#deferredSaleClawbackCents`, `#liquidationWindowOpen`; `finance.ts#accrueTermLoanInterest`; `fsa.ts#insolvencyRecovery`; `runner/results.ts#FarmScoreBreakdownSchema`, `#validateRunResultRecord`; `markets-tool-sell-spot.ts#sellSpotToolEntries`; `logistics.ts#settle_elevator`; `buyer-standing.ts#recordBuyerSale`; `marketing-contracts.ts#buyerDefaultKey`.
- committed-artifact: `docs/reference/scripted-year-baseline.json` (three 365-day attempts, all completed/unprofitable/0 harvested lots; mechanic scenarios above; lens 28 delta +349,952c via `machineLens`).
- runtime-probed (seed 1): opening NAV bases and per-bucket outlet comparison in the README.

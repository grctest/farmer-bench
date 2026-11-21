# Stage 6 — Settlement

Do indemnity, appeal, prevented-planting, FSA and insolvency paths actually settle to cash/receivables, in the right Night order, with the documented liquidation behavior?

## Intended behavior (design docs)

`lat.md/finance-night#Insurance and payroll` says `insuranceBillingNight` bills premiums and `insuranceSettlementNight` settles indemnities at year end; `#Transfers and compliance` covers grant receipts and CRP rental; `#Lending and covenants` covers interest, sweeps and covenants. `lat.md/information-programs#Insolvency and support` says `liquidationPriority`, `debtDischarge` and `fsaPaymentCents` "feed the terminal settlement in [[scoring#NAV and outcomes]]". `lat.md/finance#Obligations, tax, and bankruptcy` names `bankruptcyReason` as the authoritative terminal failure check; `lat.md/scoring#NAV and outcomes` says NAV always carries holding and forced-liquidation bases.

## What works now

- **Prevented planting settles for real.** `settleDuePreventedPlanting` posts `cash`/`other_income`, removes the scheduled item and emits `PREVENTED_PLANTING_PAID` (`src/farmbench/engine/insurance-engine.ts:241-297`); it is wired into the Night lending pass (`src/farmbench/engine/finance/lending-night.ts:31,79`).
- **Crop indemnity settles at day 365 Night.** `insuranceSettlementNight` computes `indemnityCents` from measured shortfall vs APH × coverage, applies the insured-acres fraud rule, gates on `cropClaimReadiness`, posts cash and stamps `settledYear`/`settledCents`, or emits `INSURANCE_CLAIM_BLOCKED` (`src/farmbench/engine/finance/insurance-night.ts:80-241`).
- **Appeal and non-crop claims post balanced cash entries immediately** (`registry/insurance.ts:413-465`, `:719-735`), and `get_insurance_status` reflects policy state.
- **FSA ARC/PLC pays on day 215.** `postFsaArcPlc` is wired at `lending-night.ts:35,92`; it requires an election, filed acreage and a passed spot check before posting `cash`/`gov_payments` (`src/farmbench/engine/programs.ts:839`).
- **Grant/disaster-aid receivables are real.** `apply_grant` posts `receivables`/`gov_payments` and a `grant_payment` scheduled item (`registry/programs.ts:204-253`), and `grantReceiptsNight` books receipts (`lat.md/finance-night#Transfers and compliance`). Note the accumulated RF-17 leak also settles immediately through this same cash path.
- **Bankruptcy is a single shared predicate.** `bankruptcyReason` (`src/farmbench/engine/scoring.ts:690`) checks loan default, payment-failure cascade, three insolvent days and persistent negative cash, and is shared by snapshots, dispatcher and scoring. The dispatcher gate allows `get_*` reads and `reflect` after termination (`src/farmbench/runner/invoke-guards.ts:27-29`).

## What is broken or missing now

1. **RF-12 (still-open) — documented insolvency mechanics are dead.** `isInsolvent`, `liquidationPriority` and `debtDischarge` exist only in `src/farmbench/engine/fsa.ts:4,27,42` and public barrels; no runtime callers (grep verified). Terminal settlement uses `forcedLiquidationBreakdown`/`FORCED_LIQUIDATION_HAIRCUTS` in `scoring.ts` instead. The `lat.md/information-programs#Insolvency and support` "feeds the terminal settlement" claim is inaccurate in code.
2. **`get_fsa_payment` still has a caller-supplied calculator branch (still-open).** For non-ARC/PLC ids it returns `fsaPaymentCents(baseAcres, rate, enrolled)` from caller arguments (`registry/finance.ts:960-1014`), so an agent can be told a large "payment" that never settles; the description now labels this "Calculator mode", which discloses but does not fix it. The ARC/PLC branch above it is state-backed.
3. **Crop insurance is not a standalone survival net (disclosed, still true).** The `insuredAcres > plantedAcres × 1.05` fraud gate denies all indemnity to a non-planter, keeps the acres insured and fines 25% of premium (`insurance-night.ts:115-166`). The `enroll_insurance` description now states this (`registry/insurance.ts:60-61`).
4. **Settlement-price calibration is still unused (RF-5, partial).** `rmaHarvestPriceCentsPerBu` (`calibrated-finance.ts:189-191`) has no callers; settlement uses `policy.projectedPriceCents` (`insurance-night.ts:167-172`). Enrollment now derives that price from the RMA profile, so the basis is no longer caller-chosen — but RMA revenue-protection harvest-price replacement is absent.
5. **No agent-visible receivables preview (still-open).** `get_upcoming_obligations` deliberately excludes inflows, so the agent cannot preview when an approved claim or grant will land except in the tool result `dueDay` / notices.

## Exact fixes

- Wire `liquidationPriority`/`debtDischarge`/`isInsolvent` into `forcedLiquidationBreakdown`/`terminalSettlementPayout`, or remove the "feeds terminal settlement" documentation and public exports (RF-12).
- Change `get_fsa_payment` to read election/base acres/spot-check state by crop; keep the calculator under a clearly named `preview_*` tool.
- Use `rmaHarvestPriceCentsPerBu` (or the greater of projected/harvest price) in `insuranceSettlementNight` (RF-5).
- Add `get_receivables` or an `inflow` section to `get_upcoming_obligations` so claims can be planned against known inflows.

## Fixed-seed evidence (seed 1)

Settlement wiring verified statically: `settleDuePreventedPlanting` at `lending-night.ts:79`, `postFsaArcPlc` at `:92`, `insuranceBillingNight`/`insuranceSettlementNight` at `finance-system.ts:99,101`. `fsa.ts` helpers have zero call sites outside barrels. The seed-1 probe that paid 50,000,000¢ through `claim_non_crop_loss` confirms the new RF-17 cash leak settles immediately through the balanced-ledger path.

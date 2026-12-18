# Stage 7 — Profit (cash, receivables, NAV, repeatability, economics)

**Stage verdict:** **Not verifiable** for economic viability; **Partially functional** for the technical settlement loop. No fixed-seed dispatcher probe was authorized, so no 365-day persona profit is claimed. Source arithmetic establishes the cost/benefit channels and proves depopulation indemnity is a loss-mitigation transfer, not a mint.

Evidence basis: source-verified for mechanics; runtime not re-probed for outcomes. Seed 1 / `realism_v1` / `individual` detail / opening `H-001` / 365-day horizon (recorded in `README.md`).

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_observation`, `get_upcoming_obligations` | Generated read tools | `registry/observability.ts`, `registry/finance.ts`, `registry/observe.ts` | source-verified | Pass |
| Reachable | Reads | phase `'*'` | registry | source-verified | Pass |
| Executed | Settlement | Ledger postings from vaccine, diagnostic, purchase, movement fine, sale, mortality, depopulation | traced in stages 2-6 | source-verified | Pass |
| Effective | Cash/NAV | `accountBalanceCents(ledger,'cash')` re-derived after each posting; NAV from `computeNav` | `ledger.ts`, `scoring.ts` | source-verified | Pass |
| Observable | Payable wall | `get_upcoming_obligations`, `Observation.cashFlow`, high-severity finance alert when payables > cash | `lat.md/finance.md` 63 (committed-artifact); `finance/obligations-night.ts#upcomingObligationItems` | source-verified | Pass |
| Settled/durable | Invariants | `assertLedgerBalanced`, `assertFinance`, `assertLedger` each tick | `invariants.ts` 127-240; `tick.ts` 109-118 | source-verified | Pass |
| Repeatable | Second cycle / year boundary | Guard paths fail safely; year rollover handled by clock + file-accrual dates; no harness fault proven (runtime not probed) | `tick.ts`, `clock.ts` | source-verified / runtime not re-probed | Technical support present; runtime unproven |
| Economical | Profitability | Not established by source; seed-1 and reference-year figures are committed artifacts, not persona proof | `CHANGELOG.md`, `docs/reference/...` | committed-artifact / not re-probed | **Not verifiable** |

## Reconciliation of the containment levers (all source-verified)

| Lever | Cash / NAV channel | Source symbol | Sign for the persona |
|---|---|---|---|
| Vaccination (`husbandry_task`, `run_herd_diagnostic`) | Paid chore or veterinary/cash posting; no asset created; efficacy only if seeded roll passes | `animal-care.ts` 620-648; `herd-health-programme.ts` 362-399 | Cost; probabilistic benefit |
| Programme scheduling | Free to schedule; diagnostic paid 800-2,500c per task | `herd-health-programme.ts#HEALTH_TASKS`, `#scheduleHealthProgramme` | Cost |
| Predation install / hygiene / disposal | Priced controls (electric fence 35,000c etc.), hygiene round, disposal cost; hygiene lowers disease multiplier | `predation.ts#PREDATOR_CONTROLS`, `#checkBarnHygiene`, `#chooseDisposalMethod`, `#predationIntroductionMultiplier` | Cost, risk reduction |
| Purchase + arrival standstill | `cash` credit at buy, livestock asset debit, starter feed inventory debit; 6-day quick-resale block freezes revenue | `registry-livestock-sales.ts` 2131-2148; `livestock-husbandry.ts#arrivalStandstill` | Cash out, delayed revenue |
| Movement certificate | No fee on issue; evasion fine 25,000c once per movement id if HPAI avian ban evaded | `livestock-movements.ts#issueMovementCertificate`; `sale-gate.ts#postEvasionFine` | Free gate; fine on evasion |
| Treatment + withdrawal | Paid treatment; sale blocked for longest outstanding course; `animalIds` scoping allows partial sale | `livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`; `livestock-cohorts.ts#saleGateForHerd` | Cost + delayed revenue |
| Blocked sale | Handler returns before mutation; `evasionFineCents` echoed; no cash/head movement | all 7 gate call sites (see `standstill-and-sale-gates.md`) | Revenue delayed, not lost |
| Mortality / within-herd prevalence | Integer head loss + mortality debt + `losses` debit / `livestock` credit | `livestock-tick.ts` 1211-1257; `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#livestockWriteOffEntries` | Asset loss |
| Depopulation + indemnity | Removed head and value; 50% indemnity into `cash` from `gov_payments`; write-off for full removed value | `registry-livestock-followups.ts#depopulateFollowup` 607-647; `livestock-reportable.ts#DEPOPULATION_INDEMNITY_RATE` | Net NAV loss (50% recovered) |

**Source-derived arithmetic:** for a herd of book value `V`, full depopulation pays `round(0.5V)` into cash, removes `V` of livestock asset, and books a `V` loss/write-off. NAV change ≈ `-0.5V` (cash +0.5V, livestock -V, income +0.5V and expense -V net to -0.5V in retained earnings). Indemnity therefore cannot mint value; it recovers half of a loss already realised. This is a **source-verified impossibility of indemnity-driven profit**, not a runtime claim.

## Settlement authorities (source-verified)

- **Ledger:** `postLedgerEntry` rejects unbalanced postings and appends monotonic `POST-` ids (`ledger.ts#postLedgerEntry` 150; `lat.md/finance.md` 9-15 committed-artifact). `assertLedgerBalanced` (`ledger.ts` 438) guards state checks.
- **Cash mirrors:** each money handler derives `finance.cashCents` from the posted ledger via `accountBalanceCents(ledger,'cash')` (e.g. `herd-health-programme.ts` 398, `depopulateFollowup` 645, `sale-gate.ts#postEvasionFine` 431).
- **NAV:** `computeNav` (`scoring.ts` 1032-1038) uses `state.finance.cashCents` (839) plus `herd.valueCents` summed (797-800), weaned premium (801-804), receivables (811), and liabilities (829-837). Forced-liquidation haircut for livestock is 0.85 (1059).
- **Invariants:** `assertSummaryInvariants` runs every tick; `assertStateInvariants` runs at night close in the season path because `facade.ts#endPhase` forwards `validate:false` on non-night phases (`tick.ts` 109-118; `lat.md/simulation.md` 23). Callers can opt into full per-tick checking with `validate:true`/`validateAlways`.
- **Scoring:** NAV basis selection and terminal payout in `scoring.ts` (bankruptcy `bankruptcyReason`, `terminalSettlementPayout`); scoring policy hash `SCORING_POLICY_VERSION = 'farmbench-scoring-v3'` (1111-1132).
- **Observation:** `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_upcoming_obligations` expose the same postings; no independent counter (`lat.md/finance.md` 69-85 committed-artifact).

## Repeatability / year boundary

- **Source-verified:** guard paths return before mutation (gate rejections, depopulate malformed head, vaccine interval, task due date, evasion forfeiture), so retries are safe. High-water ids (`MV-`, `MOV-`, `TRT-`, `uniqueNoticeId`) prevent id reuse across retries. Year rollover uses `yearIndex*365+day` ordinals for standstill/certificate/expiry; `processLivestock` pickup carries `cropYearIndex` across day-365 (`lat.md/tool-plumbing.md` 25 committed-artifact).
- **Not re-probed:** whether a second containment-and-recovery cycle or a full 365-day seed-1 run reaches terminal state without harness faults was not tested. No claim is made.
- **Fixed-seed dispatcher probe:** explicitly skipped; no runtime behaviour re-probed.

## Technical support vs economic viability — separate results

- **Technical support:** **Partially functional.** All seven stages have registered tools and live handlers; settlement and invariants are wired; three High findings (BF-BIO-01/02/03) remain in the outbreak/sale/recoverability path.
- **Economic viability:** **Not verifiable.** Source proves the containment levers are cost-bearing and that indemnity is sub-book-value, but does not prove a containing, standstill-honouring, indemnity-only-when-ordered agent can finish the season profitably. Seed-1 profitability and the generic reference-year figures in `CHANGELOG.md`/`docs/reference/**` are **committed-artifact** and are deliberately not used as persona proof.

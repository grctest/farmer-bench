# Stage 7 - Profit

**Persona intent.** Turn a full 365-day price-locked season into a profit: locked prices should be rewarded, and shortfalls, defaults, rolls, cancellations and adverse hedges should be punished through real postings, with terminal ledger, receivables, margin, both NAV bases and invariants reconciling.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run, so no profit figure is claimed.

**Stage verdict: Not verifiable (source-only).** The profit mechanics are present in source and have the right sign in each path I could read, but a 365-day run cannot be executed under this audit's constraints, and the contract loop has hard blockers (CDM-01, CDM-02, CDM-03) that make a clean season path unreliable. Neither generic reference profitability nor one seed could establish this persona anyway.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reward for locked price | `sign_marketing_contract` + delivery | stage 2 | contract price = spot at sign × 1.045 (forward) | delivery pays stored price × standing × grade | settlement | contract fields | receipt | `crop_sales` credit, cash/receivables debit | `marketing-contracts.ts#forwardOfferPriceCents` line 395; `#settleDueForwardContracts` line 832 | source-verified (direction only) |
| Punish shortfall | automatic | n/a | buyback at delivery spot + `15 × (2 − termsMultiplier)`; `payOrAccrue`; lien; default marker | payable/cash; contract defaulted | settlement | defaulted contract invariant | `CONTRACT_DEFAULT` | marketing debit, cash credit/AP credit | `marketing-contracts.ts` lines 1330-1456 | source-verified (direction only) |
| Punish default | automatic | n/a | standing −25, reputation −25/30, marker | `marketSalePaths`, `reputation` | settlement | marker in applications | notices | later 50% receivable haircut | `reputation.ts#recordDefaultReputation` line 262; `marketing-contracts.ts` lines 936-1038 | source-verified |
| Roll economics | `roll_forward_contract` | stage 3 | fee posted, contract repriced to engine spot | contract price | settlement | open contract | `unrealizedSpreadCents` | fee marketing/cash | `marketing-contracts.ts#contractRollOutcome` line 1526 | source-verified (direction only) |
| Cancel economics | `cancel_forward_contract` | stage 3 | `net = contracted − buyback − fee`, posted | contract `cancelled` (rejected by invariant) | none | invalid status | `CONTRACT_CANCELLED` (never commits) | would post cash/marketing | `marketing-contracts.ts#contractCancelOutcome` line 1592 | source-verified |
| Adverse hedge | `open_option`/`settle_option`, futures | stage 5 | premium paid, margin posted, mark/call posted, settlement at intrinsic | margin/cash | Night mark and expiry | options positions | `OPTION_MARGIN_CALL` | premium and settlement legs | `options.ts` lines 427-561; `market-system.ts` lines 2101-2194 | source-verified (direction only) |
| Terminal NAV | scoring | `scoreFarmRun` | folds opening/terminal on holding and forced bases; bankruptcy forces forced | none | end of attempt | `SCORING_POLICY_HASH` pins policy | breakdown + stewardship signals | margin and receivables at par; no derivative mark | `src/farmbench/engine/scoring.ts#scoreFarmRun` line 1291; `#computeNav` line 1032; `#forcedLiquidationBreakdown` line 1370 | source-verified |
| Terminal settlement | `terminalSettlementPayout` | attempt end | forced basis payout less deferred clawback and accrued liabilities | posts only on forced basis | `season/attempt.ts` terminal settlement | `AttemptSettlementManifest` | n/a | balanced ledger entries | `scoring.ts#terminalSettlementPayout` line 1702; `src/farmbench/season/attempt.ts` line 210 | source-verified |

## What the source supports

- **Sign of the incentives is right.** A forward locks a 4.5% premium over the signing spot; a shortfall is bought back at delivery spot plus a standing-scaled adder and booked through `payOrAccrue` (cash then accounts payable); a default docks standing and reputation; rolls charge a band-clamped fee; cancels compute a signed spread; option premium and margin are real postings, and expiry settles at the engine intrinsic. None of these is a free win.
- **Posting once.** Contract status transitions gate delivery, deferred receivables zero on payment, option status gates settlement, futures positions are removed on close/expiry/liquidation, and margin deposits update the position so a call is not charged twice. The V35-01 area (repeated margin deposit settlement) reads as closed in current source: `depositFuturesMargin` adds the deposit to the position and `postOptionMarginCalls` adds the call to `marginCents`.
- **NAV reads postings, not labels.** Receivables and margin are ledger balances at par; inventory is the lot book; liabilities come from obligations and term loans.

## What the source does not support

- **A clean season path.** Wet deliveries (or a contract moisture spec) can trip the contract invariant at Night (CDM-01), and the two recovery tools cannot commit (CDM-03). A 365-day run that uses the full contract rail is therefore not reliably completable.
- **Profitability.** No seed was run. The committed reference year is a different persona and all three seeds are published unprofitable (`docs/reference/scripted-year-baseline.json`, committed artifact). The persona's edge - locking a 4.5% premium and avoiding basis risk - is a modest, path-dependent spread; establishing whether it beats the shortfall/roll/margin costs needs authorized fixed-seed attempts.
- **A second cycle.** The horizon is one crop year; a second contract/option cycle within a run is possible in principle (contracts can deliver and new ones be signed) but was not executed or proven.
- **Complete terminal accounting.** Open futures/option positions are not marked in NAV (CDM-09), so a terminal state with a losing short option can overstate both bases; a short put can be under-margined while ITM (CDM-05). Terminal ledger, receivables and margin reconcile by construction, but the *economic* terminal position with derivatives is incomplete.

## Economic assessment (source-derived, not a run result)

- A forward locks spot × 1.045. If spot falls 20%, delivery beats spot by ~30.6%; if spot rises 20%, delivery loses ~12.9% versus spot. Direction is symmetric; no edge is proven.
- A shortfall costs roughly delivery spot + 15 c/bu on the missing bushels, plus standing/reputation hits and a possible 50% receivable haircut (CDM-04) - a strong penalty, but the haircut is misattributed.
- A short option collects premium but carries unbounded loss at expiry; margin is posted and calls are charged. Under CDM-05 the put side can carry a large un-margined loss.
- Min-price pays a fee of `min(26.5 c/bu, 1.5% of floor)` at signing; it is the only contract variant with a real upfront fee.

## Findings tied to this stage

- **CDM-01 (Critical)**, **CDM-03 (High)**, **CDM-05 (High)**, **CDM-09 (Medium)**, **CDM-13 (Medium)**.

## Probe design that would change the verdict (needs operator authorization)

A fixed-seed 365-day attempt on the `standard` opening, ruleset `realism_v1`, driving: sign one 5,000 bu corn forward at a harvest-week delivery; deliver 4,000 dry bushels and leave 1,000 short (shortfall); open a short corn call and a short corn put; hold both to expiry; collect one deferred-pay receivable; appeal one default. Success criteria: no harness error; both NAV bases reconcile; `settlementCents` posts once; final cash/ledger identity holds; and the terminal NAV is compared with a no-contract control on the same seed. A paired control is required before any profitability claim.

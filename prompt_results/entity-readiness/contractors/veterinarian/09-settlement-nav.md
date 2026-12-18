# Stage 9 – Settlement and ledger/NAV

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

`postLedgerEntry` debits `professional_fees` 25,000¢ for the consult and posts procedure fees (8,000¢ call, 1,500¢ pregnancy check, 12,000¢ assisted birth, 15,000¢ + 2,500¢/head euthanasia, routine-care fees) exactly once each; no second charge occurs when the reply arrives; `scoreFarmRun` counts them in NAV; the herd-state change and fees survive the next tick and the year boundary.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 9.1 | Consult fee debits `professional_fees`, credits `cash` | source-verified | `consultation.ts` l.523-539 | Pass |
| 9.2 | The reply posts no second charge | source-verified | `advanceConsultationNight` l.593-788 has no `postLedgerEntry` | Pass |
| 9.3 | `professional_fees` and `veterinary` are real expense accounts | source-verified | `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` l.112 (`veterinary`), l.117 (`professional_fees`) | Pass |
| 9.4 | `call_vet` posts 8,000¢ × standing once to `veterinary` | source-verified | `call-vet.ts` l.45-69 | Pass at neutral standing (8,000¢) |
| 9.5 | Pregnancy check posts a flat 1,500¢ once | source-verified | `registry-livestock-husbandry.ts` l.689-738 | Pass per call; no once-per-day guard (repeatable across rounds) |
| 9.6 | Assisted birth posts 3,000/12,000/35,000¢ (jack/vet/section) | source-verified | `livestock-ration.ts#ASSIST_FEES_CENTS` l.1342-1346; handler l.825-830, l.868-876 | Pass |
| 9.7 | Euthanasia posts 15,000¢ + 2,500¢/head, both × standing | source-verified | `animal-care.ts` l.1660-1683 | Pass at neutral standing |
| 9.8 | Routine procedures post per-head cost | source-verified | `routine-husbandry.ts` l.266-269, l.309-336 | Pass |
| 9.9 | The vet script fee posts 8,000¢ to `veterinary` | source-verified | `animal-care.ts` l.1555-1572 | Pass |
| 9.10 | Sync protocols post 26,000–38,000¢ and embryo transfer 250,000¢ | source-verified | `advanced-reproduction.ts` l.52-80, l.136-155, l.204-209, l.425 | Pass |
| 9.11 | Care `vet` task posts 15,000¢ to `veterinary` | source-verified | `animal-care.ts` l.586-591; `care.ts` l.117-123, l.185 | Pass |
| 9.12 | Every settlement is exactly once under replay | source-verified | dispatcher idempotency key (name + args hash + phase + round, `runner/dispatcher.ts`), plus the routine same-day guard (`registry-livestock-husbandry.ts` l.1405-1421); no vet path posts on a later tick | Pass in the reviewed surface; one paid no-op repeat is possible (VET-117) and the direct pregnancy check is repeatable across rounds |
| 9.13 | `scoreFarmRun` counts the fees in NAV | source-verified | `scoring.ts#collectRawSums` l.766-878 reads `cash` (l.839) and liabilities; `#computeNav` l.1032; terminal score `#scoreFarmRun` profit l.1348 | Pass – fees lower cash, therefore NAV and profit |
| 9.14 | Herd-state change survives the next tick | source-verified | herd patch is persisted state committed by the dispatcher; `assertLivestock` l.546-549 validates health bounds | Pass (no runtime probe) |
| 9.15 | Fees and records survive the year boundary | source-verified | the ledger is year-independent; consultation expiry is computed with `addInfoDays` (`info-state.ts` l.320-329) and compared on absolute days (l.337-345); vet scripts use `absoluteRunDay` (`livestock-husbandry.ts` l.1130-1143) | Pass |

**Loop dimensions** – Tool/schema: every vet fee path (`manage_consultation`, `manage_livestock`, `husbandry_task`, `issue_vet_script`, `euthanize_livestock`, `schedule_sync_protocol`, `transfer_embryo`, `run_herd_diagnostic`). Registration/availability: as in the stage-6 table. Handler: the individual handlers named in the matrix. Engine mutation: ledger postings plus herd/inventory/script changes. Scheduler/Night: no fee settles on a later tick; the reply posts nothing. Persisted state/invariants: journal balanced (`assertLedgerBalanced`), cash/ledger summary each tick (`tick.ts` l.105-118), consult fee band (`invariants-extra.ts` l.1587-1592). Observation/alert: not applicable to the postings themselves. Ledger/NAV: `professional_fees`/`veterinary` expense vs `cash`; NAV cash line (`scoring.ts` l.839), terminal profit l.1348. Source symbol: `postLedgerEntry`, `accountBalanceCents`, `collectRawSums`. Evidence class: source-verified (no runtime probe).

## Full trace

- **Consult.** `requestConsultation` → `postLedgerEntry(professional_fees debit, cash credit)` (l.523-539) → `finance.cashCents = accountBalanceCents(ledger,'cash')` (l.545). Reply: no posting.
- **Call vet / euthanasia / routine / script / care / sync / ET.** Each handler posts a balanced `veterinary`/`cash` (or `wages` for milking) entry and re-derives cash from the posted ledger: `call-vet.ts` l.79-83; `animal-care.ts` l.1567-1572, l.1678-1683, husbandry care l.586-591; `routine-husbandry.ts` l.355-363; `advanced-reproduction.ts` l.143-154. The emergency dose path in `registry-livestock-followups.ts` l.785-813 posts a poisoning vet bill to `veterinary` too.
- **NAV.** `collectRawSums` sums assets and subtracts `debt`/`obligations` (l.830-877); cash is an asset line (l.839). There is no consultation or prepaid-advice asset, so a paid consult is a pure NAV cost until the advice changes a later decision. No double count exists between `professional_fees`/`veterinary` expenses and NAV buckets.
- **Invariants.** `assertLedgerBalanced` guards the journal; `assertSummaryInvariants` runs every tick (`tick.ts` l.105-118); `assertConsultationState` validates the fee band for the vet (0.9–1.1 × 25,000, `invariants-extra.ts` l.1587-1592).

## Verdict

**Pass.** Every vet fee named by the prompt is posted once per action to a real expense account, the reply is free of a second charge, and NAV reads the resulting cash/liabilities from the same ledger. The only settlement-quality caveats are the repeatable paid no-op (VET-117) and the repeatable pregnancy check, not double counting.

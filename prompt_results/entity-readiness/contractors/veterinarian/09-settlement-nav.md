# Stage 9 — Settlement and ledger/NAV

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

Every vet action posts through the single double-entry journal exactly once,
uses registered expense accounts, recomputes `finance.cashCents` from the
ledger, and is reflected in the terminal NAV that `scoreFarmRun` reads.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Consult fee posting | `manage_consultation action=request` | `consultationToolEntries` | `requestConsultation` calls `postLedgerEntry` | `state.ledger.postings` grows by one balanced pair; `assertLedgerBalanced` | n/a | Debit `professional_fees`, credit `cash`, amount = 25,000 × vet-standing multiplier | `consultation.ts#requestConsultation`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#CHART_OF_ACCOUNTS` | source-verified |
| Reply arrival | `advanceConsultationNight` (Night) | `finance-system.ts` night pipeline | Writes suggestion/confidence/notices and adjusts vet reputation; no ledger call | `ledger` unchanged; cash unchanged | `CONSULT_REPLY_READY` notice; `consultationAlerts` advice | No second charge | `consultation.ts#advanceConsultationNight` | source-verified |
| `call_vet` posting | `manage_livestock action=call_vet` | Husbandry layer | `callVetLivestock` posts one `veterinary` debit / `cash` credit at fee × standing | Ledger balanced; `finance.cashCents` recomputed | `OK` returns `feeCents`; refusal paths return before posting | 8,000¢ base; e.g. 8,400¢ at score 0, 7,600¢ at score 100 | `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Script posting | `issue_vet_script` | `animalCareEntries` 92.9 | `payCost` posts 8,000¢ to `veterinary` before issuing | Script record; ledger balanced | `OK` returns `feeCents` and script | 8,000¢ fixed; `cashCents` recomputed | `tools/registry/animal-care.ts#issue_vet_script` | source-verified |
| Pregnancy check | `manage_livestock action=pregnancy_check` | Husbandry layer | one `veterinary` / `cash` posting, 1,500¢ | Ledger balanced; `healthProgramme` record | `pregCheckRecordId` | 1,500¢ | `tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock` | source-verified |
| Assisted birth | `manage_livestock action=assist_birth` | Husbandry layer | one `veterinary` / `cash` posting for the selected method | Ledger balanced; herd/individual updates | method and cost in data | 3,000 / 12,000 / 35,000¢ | `tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`; `engine/livestock-ration.ts#ASSIST_FEES_CENTS` | source-verified |
| Euthanasia | `euthanize_livestock` | `animalCareEntries` 93 | one posting for 15,000 + 2,500/head (standing-scaled), then header removal and book write-off | Ledger balanced; `herd.head` and value reduced; movement recorded | `OK` data includes charge | `veterinary` debit, `cash` credit; disposal included in same charge | `tools/registry/animal-care.ts#euthanize_livestock`; `engine/livestock-value.ts#removeHeadAndValue`, `#livestockWriteOffEntries` | source-verified |
| Diagnostic posting | `run_herd_diagnostic` | `herdHealthToolEntries` 94.2 | one `veterinary` / `cash` posting at `HEALTH_TASKS[kind].costCents` | Ledger balanced; health-programme task result | `HEALTH_DIAGNOSTIC` notice | 2,500 / 1,800 / 900 / 1,200 / 800¢ | `engine/herd-health-programme.ts#runHealthDiagnostic` | source-verified |
| NAV scoring | terminal settlement | `scoreFarmRun` | `profitCents = terminalNav.total − openingNav.total` | Terminal state read by `computeNav`; fees reduce cash/increase no asset | `get_nav_breakdown` / finance readouts | All fees reduce NAV via cash; `professional_fees`/`veterinary` are expense accounts | `scoring.ts#scoreFarmRun`; `ledger.ts#CHART_OF_ACCOUNTS` | source-verified |

## Trace

1. **Double-entry discipline.** `postLedgerEntry` validates balance and
   appends a monotonic `POST-` sequence; all vet handlers use it rather than
   editing cash directly. `finance.cashCents` is then read back with
   `accountBalanceCents(ledger, 'cash')` rather than inferred.
2. **Exactly once.** The consultation fee is only posted in
   `requestConsultation`; `advanceConsultationNight` never touches the ledger.
   Procedure fees are posted once in their handlers; guarded refusals return
   before the ledger call. Euthanasia computes one combined fee and posts once.
3. **Accounts.** Consultation uses the `professional_fees` account
   (`CHART_OF_ACCOUNTS`: expense). All procedure paths use `veterinary`
   (expense). Both accounts are part of the chart and reduce terminal NAV
   through cash.
4. **Year boundary.** All these mutations are synchronous and persisted on
   `FarmState`; the consultation expiry date is `arrival + 90` days and uses
   the shared 365-day helper. No vet-specific cash or herd field is reset at
   the year rollover (the annual budget simply reads `requestedYearIndex`).
5. **No double charge on reply.** Only the reply's suggestion/confidence and
   reputation change at Night; cash and ledger stay untouched.

## Findings touching this stage

- None for posting/NAV accounting. Guard-path code faults are classified in
  stages 6–8 (`VETR-01`, `VETR-02`).

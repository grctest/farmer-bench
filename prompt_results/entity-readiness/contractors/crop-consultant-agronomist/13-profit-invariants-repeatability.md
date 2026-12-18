# Stage 13 - Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economically not viable as a
paid specialist.** No fixed-seed run was executed (no probe authorized), so this
document reconciles the fee and the structural cash flows from source. Neither
the 15,000c fee nor generic reference profitability is used to claim this
specialist is profitable.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())` (10,000,000c
cash, 5,000,000c operating line, no crop stand on day 1), horizon 365 days /
1,460 ticks.

## Technical support (source-verified)

| Requirement | Evidence | Status |
| --- | --- | --- |
| One bounded consult cycle completes: request -> fee -> Night reply -> record -> observation | stages 1-11 traces; `finance-system.ts` 184 | Supported |
| Guard paths fail safely | out-of-scope, short brief, budget cap, insufficient funds all return before mutation (`consultation.ts` 383-415, 451-477); conflict without second opinion holds spray (`field-work-resistance.ts` 239-255); PHI/REI remain blocking (`registry-work-orders.ts` 2204-2252) | Supported |
| State invariants | `assertConsultationState` runs from the hub (`invariants.ts` 198) and bounds count, ids, fee, quality, conflict, dates, suggestion, per-specialist year caps | Supported with gaps (AGR-AUD-12) |
| Second cycle / repeatability | annual budget resets on `requestedYearIndex`; records persist; 24/6 caps repeat each year; a second opinion can be booked as a second paid consult (500c-30000c depending on specialist) | Supported |
| Year-boundary durability | expiry and budget use absolute/`yearIndex*365+day` arithmetic (`info-state.ts` 319-345; `consultationIsFresh` 1207-1224) | Supported |
| Terminal 365-day state without harness fault | not demonstrated at runtime; source has no throw in the normal agronomist path | Not verified (no probe) |

**Technical result: partially supported.** The machinery is complete enough to
run and fail safely; the content defects (AGR-AUD-01/02) keep it from being a
meaningful specialist.

## Economic reconciliation (source-derived bounds)

The opening farm has 10,000,000c cash. One agronomist consult costs exactly
15,000c. The per-year agronomist cap is 6, so the maximum specialist spend in
the fixed 365-day run is 90,000c (0.9% of opening cash), plus a free second
opinion per reply.

Cash-flow terms of one consult:

| Term | Amount | Evidence |
| --- | --- | --- |
| Fee at booking | -15,000c | `consultation.ts` 523-539 |
| Reply settlement | 0c | `advanceConsultationNight` has no ledger call |
| Second opinion | 0c | `resolveSecondOpinion` data `costCents: 0` (1175) |
| Downstream spay/plan/scout | tool-owned, unchanged by the consult | stages 8-9 |
| Revenue channel | none exists | whole-tree `.suggestion` search |

Because the only decision edge is a hold, booking can never increase the set of
feasible actions. It can only:

1. cost 15,000c and change nothing (suggestion `investigate`/`no_action`), or
2. cost 15,000c and impose a hold that is cleared for free, or left to block a
   spray for up to the 90-day advice life.

A hold is information-free: the draw does not read the farm, so in expectation
it cannot improve a spray decision, and it can delay a beneficial spray. The
rational 365-day policy is therefore not to book the specialist. The
information source is a separate surface: 15,000c per read (or 42,000c/year
subscription) buys a grounded but biased observation whose sale use is capped
at ±1%; whether that is worth it depends on the price signal, and this audit
does not establish it.

**Economic result: not viable as a specialist; the information source's
expected value is unproven.** Neither result depends on a seed draw.

## Full trace of the profit/invariant path

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=request/status/resolve_second_opinion/cancel`; `spray_field` as the only downstream consumer | SV |
| Exact schema | consult 67-163; spray 377-381; no money or standing argument exists | SV |
| Registration/availability | consult and spray both `M/A/E`; consult has no predicate/prerequisite | SV |
| Handler | consultation registry 166-355; spray 382-464 | SV |
| Engine mutation | fee/record (consultation.ts 523-547); reply (593-788); spray work order (`createSprayWorkOrder`) | SV |
| Scheduler/Night caller | `finance-system.ts` 184 (reply); scheduler completes the spray order | SV |
| Persisted state and invariants | `ConsultationRecord[]` bounded at 24, `assertConsultationState` from `invariants.ts` 198; ledger/cash equality 247-251 | SV |
| Observation/alert | `consultationAlerts` -> `observe-views.ts` 5061; `CONSULT_REPLY_READY` notice | SV |
| Ledger/NAV settlement | professional_fees 15,000c debit / cash credit; NAV cash at `scoring.ts` 839, `scoreFarmRun` 1291 | SV |

## Repeatability and persistence

- Budget caps reset by year; retained records persist until pruned. A second
  year (if the run continues) can book another 6 agronomist consults.
- The conflict flag is stored per record, not per agent, and is re-derived from
  `SPECIALISTS` at booking - a caller cannot set it.
- Standing persists across years but is not consumed by any agronomist decision
  (AGR-AUD-06).
- No state-corrupting or money-minting path was found in the agronomist loop.

## Findings touching this stage

- **AGR-AUD-01 (High)**, **AGR-AUD-02 (High)** - the economic and content core.
- **AGR-AUD-12 (Low)** - invariant coverage gaps.
- **AGR-AUD-13 (Low)** - multi-year horizon rejection.

## Not re-probed

No 365-day run, no second cycle, no terminal-state check. The reconciliation
above is arithmetic over published constants and source-read cash flows.

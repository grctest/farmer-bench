# Stage 9 — Settlement, ledger and NAV

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

`requestConsultation` posts one balanced ledger entry: debit `professional_fees`,
credit `cash`, for the 15,000¢ fee, then recomputes `finance.cashCents` from the
ledger. `advanceConsultationNight` posts nothing. Any later treatment posts its
own cost once on its own path. `scoreFarmRun`/`computeNav` include `cash`, so the
fee is reflected in terminal NAV. Records and expenses survive ticks and the
year boundary.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| One fee per consult | `manage_consultation action=request` | 92.6 | `postLedgerEntry(ledger, clock, 'Consultation: Crop consultant', [debit professional_fees 15000, credit cash 15000])`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` | `ledger.postings` persisted; entry balanced; `cashCents` derived | day posting `memo` visible in observation | debit `professional_fees`, credit `cash` | `engine/consultation.ts#requestConsultation`; `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | source-verified |
| No charge on reply | `advanceConsultationNight` | Night chain | Writes `confidence`/`suggestion`/`conflictNoted` only; no `postLedgerEntry` | reply fields persisted | `CONSULT_REPLY_READY` notice | none | `engine/consultation.ts#advanceConsultationNight` | source-verified |
| Cancellation accounting | `manage_consultation action=cancel` | 92.6 | pre-arrival refund reverses `professional_fees`/`cash`; post-arrival forfeiture debits `losses` / credits `professional_fees`; `cashCents` recomputed | record removed | `CONSULTATION_CANCELLED` notice (refund or forfeit) | balanced; no mint | `engine/consultation.ts#cancelConsultation` | source-verified |
| Treatment costs settle once | `spray_field` / `scout_field` | separate tools | Work-order execution posts chemical/operator/machine costs on those paths; consult never double-posts them | work order ledger markers | treatment/settlement alerts | separate postings | `tools/registry/field-work.ts#spray_field`; `tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| NAV includes the fee | `scoreFarmRun` | runner/scoring | `computeNav` includes `cash: state.finance.cashCents` as an asset; `profitCents = terminal.total - opening.total` | terminal state | n/a | not counted as a separate NAV line; it reduces cash and so terminal NAV | `engine/scoring.ts#scoreFarmRun`, `#computeNav` | source-verified |
| Durability across tick/year | `get_observation`; `manage_consultation action=status` | n/a | Records live in `extendedSystems.consultations.requests`; no year reset; cap counts per `requestedYearIndex`; pruning only at the 24-retention cap | invariant checks ids, caps, fee, topic, dates | `status` lists all retained requests incl. expiry | ledger retains postings | `engine/consultation.ts#consultationsFor`, `#pruneResolvedForRetention`; `engine/state/invariants-extra.ts#assertConsultationState` | source-verified |
| Invariant wiring | `assertStateInvariants` | called by `runTick` | `assertConsultationState` runs in the full hub | uniqueness, caps, fee, `briefQuality`, topics, dates, `confidence`, suggestions, deliverables | n/a | n/a | `engine/state/invariants.ts` line 203 (`{ domain: 'consultation', check: assertConsultationState }`); `engine/tick.ts#runTick` | source-verified |

## Trace

1. **Posting.** `postLedgerEntry` validates that debits equal credits; the
   consult entry is 15,000¢ each way, so the ledger stays balanced. The account
   `professional_fees` is an `expense` account in `LEDGER_ACCOUNTS`.
2. **Cash sync.** Immediately after the posting,
   `finance.cashCents = accountBalanceCents(ledger, 'cash')`, so the observation
   and NAV see the new balance without a later sync.
3. **No double charge.** `advanceConsultationNight` does not touch the ledger;
   the record's `costCents` is used only by `cancelConsultation`.
4. **Treatment cost.** If the agent then sprays, the spray work order
   /execution posts its own chemical/operator/fuel cost via the normal path;
   the consult record never re-posts it and `applyNutritionistAdvice` (the only
   advice-driven state change) is nutrition-only.
5. **Year boundary.** The annual budget uses `requestedYearIndex === clock.yearIndex`;
   older records remain retained (and counted toward `MAX_CONSULTATIONS`
   retention) but not toward the new year's budget. No path clears
   `extendedSystems.consultations` at year rollover.
6. **NAV.** `scoreFarmRun` -> `computeNav` includes `cash` in the asset total;
   a 15,000¢ fee lowers terminal NAV by exactly 15,000¢ all else equal. Any
   profit must come from the decision the advice changes, not from the fee.

## Defects touching this stage

- None.

# Stage 2 – What it actually does versus what it only records

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

A vet consultation produces a suggestion on `consult.reliability` – advice, not a healed herd. The real health change comes only from `call_vet` and the procedure actions. `callVetLivestock` applies +10 health, clears disease and quarantine, and refuses a healthy herd. A consultation must not substitute for a procedure, and a procedure must not silently produce advice. Any path where paying 25,000¢ changes herd health without a real action is a flag.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 2.1 | The consultation writes only a consultation record – no livestock mutation | source-verified | `consultation.ts#requestConsultation` l.540-586 (state spread + `ledger` + `finance` + consultations + reputation); `advanceConsultationNight` l.593-788 (records, notices, reputation only) | Pass – no `livestock` write anywhere in the module |
| 2.2 | The reply carries a suggestion from the bounded set | source-verified | `consultation.ts#CONSULT_SUGGESTIONS` l.172-178; assignment l.638-641 | Pass |
| 2.3 | The reply is drawn on the `consult.reliability` stream | source-verified | `consultation.ts` l.614-620; stream registered in `src/farmbench/core/rng.ts#RNG_STREAMS` l.82 | Pass |
| 2.4 | The reply is not hidden farm truth | source-verified | `ConsultationRecord` l.214-261 has no herd, health or disease field; status projection `registry/consultation.ts` l.253-275; committed test `tests/unit/entity-readiness/contractors-veterinarian.test.ts` l.337-356 | Pass |
| 2.5 | `call_vet` applies +10 health | source-verified | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` l.70-74 (`healthPct: min(100, health + 10)`) | Pass |
| 2.6 | `call_vet` clears disease and the disease-carried quarantine | source-verified | `call-vet.ts` l.72 → `src/farmbench/engine/livestock-disease.ts#clearHerdDisease` l.392-396 (removes the whole `disease` object, which carries `quarantined`) | Pass for disease quarantine; it does **not** clear `herd.quarantineUntilDay` or material-vector episodes (`livestock-sale-gate.ts` l.541-591) |
| 2.7 | `call_vet` refuses a healthy herd | source-verified | `call-vet.ts` l.38-44 (`health >= 100 && disease === undefined`) | Pass, but the script check precedes it (VET-118) |
| 2.8 | `call_vet` is the registered `call_vet` handler | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#HUSBANDRY_ACTION_HANDLERS` l.1586-1608 (`call_vet: callVetLivestock` l.1597) | Pass |
| 2.9 | The engine module exists and is consumed (not a dead duplicate) | source-verified | `src/farmbench/engine/livestock/call-vet.ts` (present in this tree) imported at `registry-livestock-husbandry.ts` l.12 | Pass – no missing-module finding |
| 2.10 | A consultation cannot silently substitute for a procedure | source-verified | no consultation code path calls `callVetLivestock` or mutates `livestock` (grep over `src`) | Pass |
| 2.11 | A procedure does not produce advice | source-verified | `call-vet.ts` returns herd state and fee data only; no consultation write | Pass |
| 2.12 | Paying 25,000¢ changes herd health without a real action | source-verified | none found | Pass – no such path |

**Loop dimensions** – Tool/schema: `manage_livestock` action `call_vet` (generated schema; action is a free string) and `issue_vet_script` (`herdId`, `kind`). Registration/availability: `livestockToolEntries` order 81 (`livestock.ts` l.88-101) gated by `state.livestock.length > 0` + `prerequisite: 'livestock'` (l.98-99); `animalCareEntries` `issue_vet_script` order 92.9 (`animal-care.ts` l.1527-1596). Handler: `manageLivestock` (`registry-livestock.ts` l.251) → `manageLivestockHusbandry` (l.79) → `callVetLivestock`; `issue_vet_script` invoke (`animal-care.ts` l.1538). Engine mutation: `clearHerdDisease` + `healthPct` patch (`call-vet.ts` l.70-74); script append (`livestock-husbandry.ts` l.1146-1177). Scheduler/Night: synchronous, no scheduler order; the Night livestock tick independently advances disease (`livestock-disease.ts` l.210-271). Persisted state/invariants: herd state and `extendedSystems.vetScripts`; `assertLivestock` (`invariants-livestock.ts` l.516-535, l.546-549). Observation/alert: herd disease/health in `observe-views.ts` l.4762-4818. Ledger/NAV: `veterinary` debit / `cash` credit (`call-vet.ts` l.61-69; `animal-care.ts` l.1567-1572). Source symbol: `callVetLivestock`. Evidence class: source-verified (no runtime probe).

## Full trace

- **Advice path.** `manage_consultation action=request` → `requestConsultation` (`consultation.ts` l.367) → record in `extendedSystems.consultations.requests` + fee posting. Night: `advanceConsultationNight` (l.593) resolves due replies on `consult.reliability`, writing `confidence` and `suggestion` (l.623-641), a `CONSULT_REPLY_READY` notice (l.749-759) and a vet standing delta (l.761-786). Observation: `consultationAlerts` (l.1422-1521) → `observe-views.ts` l.5061. No livestock/ledger/scoring effect beyond the fee and standing.
- **Procedure path.** `manage_livestock action=call_vet` → `manageLivestock` (`registry-livestock.ts` l.251) → `manageLivestockHusbandry` (`registry-livestock-husbandry.ts` l.79) → `HUSBANDRY_ACTION_HANDLERS.call_vet` (l.1597) → `callVetLivestock` (`engine/livestock/call-vet.ts` l.23): vet-script gate (l.31-37) → healthy-herd refusal (l.38-44) → standing-priced fee (l.45-60) → `postLedgerEntry` to `veterinary`/`cash` (l.61-69) → herd patch `clearHerdDisease` + health (l.70-74) → standing +1 (l.76-90).
- **Persistence/invariant.** The herd patch and ledger are committed by the dispatcher; `assertLivestock` validates herd health 0..100 (`invariants-livestock.ts` l.546-549) and rounded vet-script records (l.516-535). The cash/ledger invariant is why `call-vet.ts` re-derives `finance.cashCents` from the posted ledger (l.79-83).

## Verdict

**Pass on the separation.** Advice and procedure are distinct products: the consultation records advice and never heals; `call_vet` heals and never advises. Two caveats belong to other stages: the advice itself is not derived from herd state (VET-101, Stage 5/10), and `call_vet` clears more than the documented disease quarantine – reportable-disease orders included (VET-104, Stage 8).

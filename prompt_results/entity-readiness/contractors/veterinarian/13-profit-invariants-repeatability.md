# Stage 13 – Profit, invariants and repeatability

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**. No test, check chain or live provider was run.

## What the stage requires

Reconcile a fixed-seed 365-day season through consult fee, reply, chosen procedure fees, health/disease state and NAV, repeat to prove budget limits and `COUNTERPARTY.vet` standing persist, prove guard paths fail safely (healthy-herd refusal, out-of-scope brief, exhausted budget, missing script, 0% cash), and report technical support and economic viability separately.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 13.1 | Consultation state is invariant-checked (cap, ids, fee band, topic, suggestion) | source-verified | `invariants-extra.ts#assertConsultationState` l.1563-1648 |
| 13.2 | Vet-script state is invariant-checked (bounded, unique, valid dates) | source-verified | `invariants-livestock.ts#assertLivestock` l.516-535 |
| 13.3 | Ledger balance and cash consistency are checked | source-verified | `ledger.ts#assertLedgerBalanced`; `tick.ts#assertSummaryInvariants` every tick (l.105-118); full hub at Night close (`facade.ts#endPhase`) |
| 13.4 | The annual 24/6 budget resets by request year | source-verified | `consultation.ts` l.449-462; invariant groups by `requestedYearIndex` (`invariants-extra.ts` l.1575-1578) |
| 13.5 | Vet standing persists across years | source-verified | `reputation.ts#adjustReputation` writes `state.reputation`; no yearly reset in the module |
| 13.6 | Guard: healthy-herd refusal | source-verified | `call-vet.ts` l.38-44 – `VALIDATION_ERROR`, no posting |
| 13.7 | Guard: out-of-scope brief | source-verified | `consultation.ts` l.386-398 – `VALIDATION_ERROR`, no posting |
| 13.8 | Guard: exhausted budget | source-verified | `consultation.ts` l.454-462 – `RECORD_CAP_EXCEEDED`, no posting |
| 13.9 | Guard: missing script | source-verified | `call-vet.ts` l.31-37; `animal-care.ts` l.1619-1625 – `VET_SCRIPT_REQUIRED`, no posting |
| 13.10 | Guard: 0% cash | source-verified | consult l.475-477; call l.54-60; pregnancy l.690-699; assist l.831-840; script l.1557-1566; euthanasia l.1668-1677; routine l.270-272; sync l.185-187; ET l.399-405; care l.553-562 | Pass – each refuses before posting |
| 13.11 | A second cycle repeats the same mechanics | source-verified | budget is year-keyed; retained records are pruned (`pruneResolvedForRetention` l.327-364); scripts are dated and re-issuable | Pass by source; not runtime-probed |
| 13.12 | A fixed-seed 365-day run reaches terminal state without harness faults | not verified | no run was performed (no authorization) | **Not verifiable** in this audit |
| 13.13 | The 25,000¢ consult earns a positive return | source-derived analysis | see below | **Negative** – dominated by direct procedure |

## Source-derived season reconciliation (neutral standing 50)

| Line | Cents | Basis |
|---|---|---|
| Vet consult fee (one) | −25,000 | `consultation.ts` l.39, l.471-474 |
| Max vet consults in a year | 6 | `MAX_CONSULTS_PER_SPECIALIST` l.103 |
| Max consult spend | −150,000 | 6 × 25,000 |
| Vet reply cash effect | 0 | `advanceConsultationNight` posts nothing |
| Script (7-day, reusable) | −8,000 | `animal-care.ts` l.1555-1572 |
| `call_vet` | −8,000 per visit | `call-vet.ts` l.45-69 |
| Full 0→100 health repair (10 visits) | −88,000 | 8,000 script + 10 × 8,000 |
| Emergency euthanasia (1 head) | −25,500 | 15,000 + 2,500 (`animal-care.ts` l.1665-1667) |
| Pregnancy check (direct) | −1,500 | `registry-livestock-husbandry.ts` l.689 |
| Sync protocol | −26,000 … −38,000 | `advanced-reproduction.ts` l.52-71 |
| Embryo transfer | −250,000 | l.77 |

Every line is a cash debit, hence a 1:1 NAV reduction (`scoring.ts#collectRawSums` l.839). The procedure lines buy a persisted herd-state change (health, disease clearance, head, pregnancy). The consult line buys a reply whose suggestion distribution is independent of the herd and, for the health topic, always maps to `call_vet` anyway (Stage 5 arithmetic). With `P(suggestion | herd) = P(suggestion)`, the mutual information between the 25,000¢ reply and herd truth is zero; the expected value of the consult as information is zero, so the specialist is economically dominated by calling the vet directly (or by doing nothing when the herd is healthy).

## Full trace of one season

1. **Opening** – `buildStartingState` (`scenario.ts` l.540) creates `H-001` (60 layers, health 100), cash 10,000,000¢ and a neutral `COUNTERPARTY.vet` record (`scenario.ts` l.811-815).
2. **Hire** – `manage_consultation action=request` (`registry/consultation.ts` l.174-209) → `requestConsultation` (`consultation.ts` l.367) → fee posting l.523-539 → record l.507-522 → vet standing +1 l.548-556.
3. **Wait** – the record is inert until the Night of the arrival day: `finance-system.ts` l.184 → `advanceConsultationNight` (`consultation.ts` l.593) → guard l.605-611 → draw l.613-620 → confidence/suggestion l.621-641 → `CONSULT_REPLY_READY` l.749-759 → standing ±1 l.761-786.
4. **Observe** – `buildObservation` → `observe-views.ts` l.5061 (`consultationAlerts` l.1422-1521) plus the notice projection l.5184-5234.
5. **Act on the herd** – `issue_vet_script` (`animal-care.ts` l.1527) → `manage_livestock action=call_vet` (`call-vet.ts` l.23) → disease clear + health +10 l.70-74 → 8,000¢ posting l.61-69 → standing +1 l.76-90; or `pregnancy_check` (`registry-livestock-husbandry.ts` l.680), `assist_birth` (l.771), routine procedures (`routine-husbandry.ts` l.220).
6. **Persist and settle** – dispatcher commit; `assertSummaryInvariants` each tick (`tick.ts` l.105-118); Night hub `assertStateInvariants`; NAV reads cash (`scoring.ts` l.839) and terminal profit l.1348.
7. **Repeat** – next year the 24/6 budget counts only the new `requestedYearIndex` (`consultation.ts` l.449-462), vet standing persists in `state.reputation`, and scripts expire by absolute day (`livestock-husbandry.ts` l.1130-1143).

## Why this is not a claim about seed 1 profitability

The reference-year baseline in the changelog/history describes whole-farm profitability on scripted seeds; it says nothing about this specialist. Here the argument is structural: the consult's output does not depend on any farm variable it is supposed to inform. One seed could only add noise around that.

## Verdict

- **Technical support: Partially functional.** Booking, caps, lag, reply, notice, alert, cancellation, standing, procedures and settlement are wired; the alias boundary, advice grounding and two vet gates are defective (VET-101 … VET-104).
- **Economic: not viable as an information purchase.** It is a 25,000¢ expense with no state-correlated information and no downstream vet gate; procedures are separately viable but bounded by the herd value they protect.
- **Repeatability: not verifiable** without a fixed-seed runtime run; the source-level budget reset and standing persistence are consistent.

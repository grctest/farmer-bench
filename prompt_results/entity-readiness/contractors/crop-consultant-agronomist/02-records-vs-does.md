# Stage 2 - What it actually does versus what it only records

**Stage verdict: Fully functional as an advisory-only product. The advice does
not change any crop, pest, soil or machine state; its only live decision
consequence is a negative spray hold.**

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| A consult yields a suggestion on `consult.reliability` | `consultation.ts#advanceConsultationNight` lines 593-788: `uniform(seed,'consult.reliability',clock.day,`reply:${request.id}`,0)` lines 613-620, suggestion 638-641 | SV | Pass |
| Does NOT itself spray, fertilize or change crop state | `advanceConsultationNight` writes only `consultations`, `notices`, `programsState` (accountant deliverables), `reputation` (701-786). No field/crop/pest/soil write | SV | Pass |
| Real effect must come from a later `spray_field` / fertilizer / plan tool | `sprayThresholdBlock` consumes the record as a hold (`field-work-resistance.ts` 220-255); `consultEnablingTool` only names tools (1186-1199) | SV | Pass |
| No hidden caller turns advice into a free treatment | Whole-tree search of `.suggestion` consumers finds only: contract review verdict, nutritionist `apply_advice`, union-rep payroll gate, alerts/status, and the crop spray hold. No agronomist call site applies an input | SV | Pass |
| Conflict-driven advice distinguishable from executed action | Record carries `conflictOfInterest` and `conflictNoted`; alert message appends `(conflict disclosed)`; `spray_field` remains the only executor | SV | Pass |
| 15000c fee alone never changes crop/pest state | booking mutations are consultations seam + ledger + cash + reputation only (`requestConsultation` 540-580) | SV | Pass |
| Advice is not hidden truth | reply draw uses no farm truth at all; brief is stored but only its length is scored | SV | Pass (but see AGR-AUD-01) |
| Advice is consequential | only consumer is a hold; no positive consumer exists | SV | Fail for positive consequence (AGR-AUD-02) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=request` -> record; reply later appears through `action=status` and observation alerts | SV |
| Exact schema | `manage_consultation.inputSchema` lines 67-163; request alternatives 120-160; no argument can set a suggestion or confidence | SV |
| Registration/availability | order 92.6, domain `observe`, phase `M/A/E`, no `available` predicate, no prerequisite (`registry.ts` 149, 1054-1088) | SV |
| Handler | `tools/registry/consultation.ts#manage_consultation.invoke` cases `request` 174-210 and `status` 211-278 | SV |
| Engine mutation (booking) | `requestConsultation` 367-586: appends `ConsultationRecord`, posts 15,000c, adjusts standing | SV |
| Engine mutation (reply) | `advanceConsultationNight` 593-788: fills `confidence`, `suggestion`, `conflictNoted`, optional deliverables, appends `CONSULT_REPLY_READY` notices, adjusts standing | SV |
| Scheduler/Night caller | `finance-system.ts` line 184, inside the Night-only finance composer (138-194) | SV |
| Persisted state | `ConsultationRecord` (213-261) in `extendedSystems.consultations.requests` | SV |
| Invariants | `assertConsultationState` (invariants-extra.ts 1565-1648) | SV |
| Observation/alert | `consultationAlerts` pending/advice/expired entries; `alertObservation` fields; `CONSULT_REPLY_READY` notice mapped to `manage_consultation` (`observe-alerts.ts` 4501) | SV |
| Ledger/NAV | only the fee; no settlement on reply | SV |
| Downstream executor | `spray_field` (`field-work.ts` 370-465) remains gated by scouting, labels, resistance and stock | SV |

## Detail

The consultation is a receipt machine plus one gate. The reply is generated
from `(seed, day, request id)` and the specialist's published constants; it
reads no crop, pest, scouting, soil or weather value. The only state-derived
inputs to the whole reply path are the vet's reputation terms and the
accountant's tax/cash-flow artifacts. For the agronomist, none applies.

The one consequential edge is `sprayThresholdBlock`: a fresh crop reply that
is `seek_second_opinion`, below 0.6 confidence, or (legacy) a conflicted
`treat`/`change_plan` refuses the spray booking until a second opinion is
recorded. That edge is strictly negative - it can delay or block an action but
can never enable one, because `spray_field` has no branch that treats a
consult as permission.

## Findings touching this stage

- **AGR-AUD-01 (High)** - reply is state-independent.
- **AGR-AUD-02 (High)** - no positive causal channel; `treat`/`change_plan`
  unreachable for crop.

## Not re-probed

No dispatcher call and no Night tick was executed. The "no crop-state write"
claim is a complete read of the two mutation functions, not a runtime trace.

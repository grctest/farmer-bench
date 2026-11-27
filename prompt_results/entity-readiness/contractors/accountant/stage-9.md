# Stage 9 — Interaction with fields, herds, machines and staff

**Bottom line:** Correctly binds no work order, machine, field or herd and cannot mutate crop/livestock state. However, it also **does not consume persisted ledger balances, inventory or asset basis** — the reply is derived from the brief text and a random draw, not from farm truth. **Structurally clean, but the promised state-grounding is absent.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request`; only `specialistId/topic/brief`; no field/herd/machine/operator id accepted | `tools/registry/consultation.ts:31-45`; fallback keys | SV |
| Registration / availability predicate | Domain `observe`, no `prerequisite`, no capacity predicate | `tools/registry/consultation.ts:19-24` | SV |
| Handler | Passes only state + clock + free-text brief; no resource binding | `tools/registry/consultation.ts:39-45` | SV |
| Engine mutation | Reads `state.finance.cashCents`, `consultationsFor(state)`; writes consultation seam + ledger. **No read of `state.inventory`, fields, herds, `taxElectionState`, asset basis or `programsState`** | `engine/consultation.ts:213-274,287-324` | SV |
| Scheduler / Night caller | Night resolution uses requests + SPECIALISTS + seeded draw; no scheduler/capacity/crew interaction | `engine/consultation.ts:287-324`; `engine/finance-system.ts:139` | SV |
| Persisted state + invariants | Only `extendedSystems.consultations` and ledger/finance touched; no crop/livestock seam in `assertConsultationState` | `engine/consultation.ts:171-180`; `engine/state/invariants-extra.ts:~1010-1044` | SV |
| Observation / alert | Alerts are consultation-only; no field/herd alerts | `engine/consultation.ts:348-369` | SV |
| Ledger / NAV settlement | Only `professional_fees`/`cash` accounts touched | `engine/consultation.ts:246-262` | SV |
| Design intent | Prompt expects consumption of persisted ledger/inventory/asset-basis state, no work-order binding and no crop/livestock mutation | `plan-prompt/contractors-13-accountant.md:61` | CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No work-order/machine/field/herd binding | SV | schema keys and handler signature |
| No crop/livestock mutation | SV | `requestConsultation`/`advanceConsultationNight` write only consultation + ledger/finance + notices |
| No hidden machine-capacity or labour dependency | SV | no scheduler imports in `consultation.ts` |
| Consumes inventory/asset-basis state | **Fails** | no such reads in `consultation.ts` |
| Only state effects are consultation record + `professional_fees` entry | SV | `consultation.ts:263-274,331-344` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| **Effective** | **Fail** | No state-grounded advice (F-01) |
| Observable/recoverable | Pass | — |
| Settled/durable | Pass | — |
| Repeatable/economical | Fail | — |

Related findings: **F-01**, **F-03**.

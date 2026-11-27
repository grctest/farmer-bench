# Stage 7 — Service quality and gates

**Bottom line:** The accuracy/bias draw is applied to a `confidence` number, but the `suggestion` category is a uniform draw independent of accuracy/bias, and no `finance`-topic consumer exists. §179/bonus/MACRS and lender documents are coherent with state, but they are computed/filed without the accountant. **Fails the "downstream gate" requirement.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request/status`; no action to apply an election or file a projection | `tools/registry/consultation.ts:30-86` | SV |
| Registration / availability predicate | No quality gate at registration; only brief length and topic-scope checks in the engine | `engine/consultation.ts:193-212` | SV |
| Handler | Returns `confidence`/`suggestion` verbatim in `status` | `tools/registry/consultation.ts:70-80` | SV |
| Engine mutation | `draw = uniform(seed,'consult.reliability',clock.day,'reply:<id>',0)`; `confidence` shaped by accuracy/bias; `index = floor(draw*5)` picks `suggestion` **uniformly**. Low confidence (<0.6) or conflict forces `seek_second_opinion` | `engine/consultation.ts:299-323` | SV |
| Scheduler / Night caller | Draw occurs once at resolution on the `consult.reliability` stream, seeded by day + request id | `engine/consultation.ts:300-306`; `engine/finance-system.ts:139` | SV |
| Persisted state + invariants | `confidence`∈[0,1], `suggestion`∈`CONSULT_SUGGESTIONS` validated; no quality-linked artifact field | `engine/state/invariants-extra.ts:1031-1036`; `engine/consultation.ts:111-136` | SV |
| Observation / alert | Quality visible only as a label in `status`; no alert when quality is low | `tools/registry/consultation.ts:77-78`; `engine/consultation.ts:348-369` | SV |
| Ledger / NAV settlement | No gate consumes confidence; NAV unchanged by draw | `engine/scoring.ts:508,635`; no consumer found | SV |
| Tax coherence (independent path) | `taxElectionState(state)` derives eligible basis from recorded purchases; `section179DeductionCents`, `bonusDepreciationPct(2026)=20`, `depreciationScheduleCents` are state-derived; Night pass posts once/year | `engine/tax.ts:104-129,344-354,313,371-423`; `engine/calibrated-finance.ts:324-326,354-362` | SV |
| Lender document set (independent path) | `LENDER_PACKAGE_DOCUMENTS` includes `cash_flow_projection`; `file_lender_package` writes `lender_doc:<name>` markers with no content/quality validation | `engine/lender.ts:42-49,85-94`; `tools/registry/finance-credit.ts:443-479` | SV |
| Only real suggestion consumer | Spraying gate filters `topic==='crop' && specialistId==='agronomist'`, blocks low-confidence crop advice. No finance equivalent | `tools/registry/field-work-resistance.ts:127-153` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Accuracy/bias draw applied to confidence | SV | `consultation.ts:299-315` |
| Suggestion category uniform-random, not quality-graded | SV-arith | `consultation.ts:318-322` |
| Low-quality accountant draw changes no downstream gate | SV | sole consumer is agronomist crop gate |
| §179/bonus/MACRS coherent with asset basis | SV | `tax.ts:104-129` |
| Lender package respects document set by name only | SV | `finance-credit.ts:443-479` |
| Accountant projection coupled to either | **Fails** | no consultation reference in `tax.ts` or `finance-credit.ts` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Draw runs |
| **Effective** | **Fail** | Quality is cosmetic for this entity (F-01/F-04) |
| Observable/recoverable | Partial | Label only |
| Settled/durable | Pass | — |
| Repeatable/economical | Fail | No value from quality |

Related findings: **F-01**, **F-03**, **F-04**.

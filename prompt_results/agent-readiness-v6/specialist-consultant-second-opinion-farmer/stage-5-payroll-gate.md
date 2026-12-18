# Stage 5 — Payroll gate

**Persona intent.** Union advice gates wage setting from a freshness-checked reply; a stale reply
forces rebooking, and a verification-advising reply holds payroll with a specific enabling tool.

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (not consumed); rulesetId
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Functionally limited.** The gate itself is live in `pay_payroll` and fails closed
on both stale and verification-advising replies, with `manage_consultation` as the enabling tool.
Its recovery model is *rebooking*, not second-opinion reconciliation: `unionRepLabourBlock` never
reads `secondOpinion.cleared`, even though `consultEnablingTool` advertises
`resolve_second_opinion` for a verification hold (F111-05).

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `consult_union_rep` (order 92.65) and `manage_consultation action=request topic=labour`; `status` publishes the resolved labour reply and `enablingTool`. |
| Reachable | Pass | 5,000c fee, 1-day lag, labour topic; `consult_union_rep` books directly from the standard opening. |
| Executed | Pass | `advanceConsultationNight` resolves union-rep replies and emits `CONSULT_REPLY_READY` (`consultation.ts:765-777, 749-759`). |
| Effective | Pass-with-gap | `unionRepLabourBlock` blocks stale replies with `ADVICE_EXPIRED` and low-confidence/`seek_second_opinion` replies with `BELOW_ACTION_THRESHOLD`, both naming `manage_consultation` (`consultation.ts:1293-1318`; `labor-payroll.ts:51-62`). |
| Observable and recoverable | Pass-with-caveat | `consultationAlerts` emits a dedicated `replyState:'expired'` card naming `manage_consultation action=request`; but the advertised `resolve_second_opinion` hint does not clear the block (F111-05). |
| Settled and durable | Pass | Advice is persisted on the consultation record and derived from `state.clock`; no ledger effect on a blocked payroll. |
| Repeatable and economical | Pass | `unionRepLabourAdvice` picks the latest resolved labour reply by arrival; rebooking creates a fresh record with a new 90-day expiry; 6/specialist/year cap prevents free rebooking. |

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Book union advice | `consult_union_rep` `{brief\|question, requestKey?}`; or `manage_consultation action=request specialistId=union_rep topic=labour` | orders 92.65 / 92.6, phase `M/A/E`, domain `observe` | `requestConsultation(state,'union_rep','labour',…)` | 5,000c ledger fee, 1-day arrival, record stored | reply at Night | `consultations.requests`; invariant bounds fee/conflict/brief | `status`, pending alert | fee at booking only | `tools/registry/consultation.ts:358-412`; `engine/consultation.ts:77-85, 367-586` | source-verified |
| Advice authority | internal `unionRepLabourAdvice(state)` | not a tool | filters resolved `union_rep`/`labour` records, sorts by arrival, derives `stale` from expiry (defaults arrival+90) | none | n/a | reads persisted record + `state.clock` | `status.requests[]` | n/a | `engine/consultation.ts:1247-1284` | source-verified |
| Freshness gate | `unionRepLabourBlock(state)` → `ADVICE_EXPIRED` / `BELOW_ACTION_THRESHOLD` | consumed in `pay_payroll`, order 49.9, domain `labor`, phase `M/A/E` | returns block before any wage validation or cash posting | none on block | n/a | n/a | block result carries `consultId`, `reason`, `enablingTool:'manage_consultation'` | no payroll cash on block | `engine/consultation.ts:1293-1318`; `tools/registry/labor-payroll.ts:1-62` | source-verified |
| Stale rebook alert | `consultationAlerts` `replyState:'expired'` card | spread into `buildObservation` | filters stale `union_rep`/`labour` replies, message `CONSULT_REPLY_EXPIRED … rebook`, enabling tool `manage_consultation action=request` | none | n/a | reads persisted expiry | observation alert | n/a | `engine/consultation.ts:1501-1519`; `engine/observe-views.ts:5061` | source-verified |
| Second-opinion recovery | `manage_consultation action=resolve_second_opinion` | order 92.6, phase `M/A/E` | `resolveSecondOpinion` writes `secondOpinion.cleared`; **`unionRepLabourBlock` does not read it** | record gains `secondOpinion`, suggestion/confidence unchanged | none | n/a | `consultEnablingTool` still returns the resolve hint for `seek_second_opinion` | n/a | `engine/consultation.ts:1084-1177, 1186-1199, 1293-1318` | source-verified |
| Payroll settlement | `pay_payroll amountCents?` | `laborPayrollToolEntries`, order 49.9 | after the gate, validates payable wages, computes workers-comp premium from covered pay, posts ledger | posts `labor` credit / `cash` debit (exact lines beyond gate) | Night accrual | worker seams / labour state | result details | cash + ledger; NAV via cash | `tools/registry/labor-payroll.ts:25-100+` | source-verified |

## Trace details

1. **Gate is a live caller, not a dead helper.** `labor-payroll.ts:2` imports `unionRepLabourBlock`
   and `:51` invokes it before wage validation. This closes the prior audit's "block consumed in a
   live payroll handler" item.
2. **Freshness authority.** `unionRepLabourAdvice` (`:1269-1283`) compares
   `state.clock.yearIndex*365 + day` against the stored expiry (or `arrival + STALE_ADVICE_DAYS`
   for legacy records) and returns `stale: true` at or after expiry — the same inclusive
   `infoNotExpired` algebra used across the info domain.
3. **Fail-closed behaviour.** Stale → `ADVICE_EXPIRED`; `seek_second_opinion` or confidence<0.6 →
   `BELOW_ACTION_THRESHOLD`; both return `enablingTool:'manage_consultation'`. Absent advice
   returns `null` (neutral), matching the documented design.
4. **Recovery gap (F111-05).** A union-rep reply that lands below 0.6 confidence is stamped
   `seek_second_opinion`; `consultEnablingTool` then points the agent at
   `manage_consultation action=resolve_second_opinion` (`consultation.ts:1193-1196`). The two-reply
   reconciliation succeeds and sets `secondOpinion.cleared = true`, but it does not rewrite
   `suggestion` or `confidence` (`:1167-1176`). `unionRepLabourBlock` (`:1299-1317`) reads only
   `advice.stale`, `advice.suggestion` and `advice.confidence`, so the block persists. The only
   working cure is rebooking a fresh consult — which the expired alert does advertise
   (`:1515`). Crop spray and nutritionist ration consumers *do* honour `secondOpinion.cleared`
   (`field-work-resistance.ts:241`; `consultation.ts:877-889`), so the inconsistency is local to
   payroll.
5. **No money on a block.** The block returns before the wage/comp ledger path, so NAV is
   unaffected; the only cost is the original booking fee and any rebooking fee.

## Findings

- **F111-05 (Low):** payroll half of the cross-domain second-opinion loop cannot be reconciled.

## Not established

- Whether a specific seed produces a low-confidence union-rep reply often enough to matter;
  requires an authorised run.
- Runtime behaviour of the payroll block — not re-probed.

# Stage 4 — Booking, lead time and capacity

**Verdict: fully functional.** `requestConsultation` enforces both caps, the 12-character brief gate, the cash gate, and schedules a two-day-ahead reply through the Night resolver. Rejections are non-destructive and uncharged.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `MAX_CONSULTATIONS = 24` enforced | `src/farmbench/engine/consultation.ts:76`, `:213-216` (`RECORD_CAP_EXCEEDED`) | source-verified | Reachable | Pass |
| `MAX_CONSULTS_PER_SPECIALIST = 6` enforced | `consultation.ts:78`, `:217-222` (`RECORD_CAP_EXCEEDED`) | source-verified | Reachable | Pass |
| `MIN_BRIEF_CHARS = 12` enforced on trimmed brief | `consultation.ts:80`, `:209-212` (`VALIDATION_ERROR`) | source-verified | Reachable | Pass |
| Out-of-scope topic rejected before charge | `consultation.ts:193-208` (`VALIDATION_ERROR`, `field:'topic'`) | source-verified | Reachable | Pass |
| Unknown specialist rejected | `consultation.ts:190-192` (`UNKNOWN_PRODUCT`) | source-verified | Reachable | Pass |
| Insufficient cash rejects without charge | `consultation.ts:224-226` (`INSUFFICIENT_FUNDS`) | source-verified | Reachable | Pass |
| Reply scheduled state-side and resolved only after lag | `consultation.ts:227-230,239-242`; `:289-297` | source-verified | Executed | Pass |
| No caller can forge reply or skip lag | No `arrival*`/`suggestion` arg in schema (`input-schema-fallbacks.json` key set); record built in engine (`consultation.ts:233-245`); resolver ignores caller (`finance-system.ts:139`) | source-verified | Executed | Pass |
| Idempotent retry cannot double-book | Dispatcher key hashes name+args+phase+day+year (`src/farmbench/runner/dispatcher.ts:774-793`); `invokeTool` caches (`798-820`) | source-verified | Settled+durable | Pass |
| Reply queue has actionable activation path | Reply auto-resolves at Night; notice `CONSULT_REPLY_READY` emitted (`consultation.ts:333-343`) but has no enabling tool (`observe-alerts.ts:1495-1547`) | source-verified | Observable | Partial (NUT-005) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` `action:'request'`; generated closed schema keys `action|verb|specialistId|specialist_id|topic|subject|brief|question` plus shared keys (`tools/registry.ts:243-256,392-413`; `input-schema-fallbacks.ts:422-590`). There is no `force`, `replyDay` or `costCents` key in the handler reads (`tools/registry/consultation.ts:31-45`), so no cost/date forgery surface.
- **Registration / availability predicate.** Single entry (`tools/registry.ts:130`), M/A/E, no `available`/`prerequisite` (`tools/registry/consultation.ts:22-24`; `tools/registry.ts:498-517`). No inventory or certification prerequisite applies to a consult.
- **Handler.** `stringArgAny` resolves aliases (`tools/registry/consultation.ts:29-38`) → `requestConsultation`. Dispatch validation runs before the handler (`runner/dispatcher.ts:1169-1179`), normalization at `:1385-1389`.
- **Engine mutation.** On success only: consultation record appended, ledger posted, `finance.cashCents` recomputed from `accountBalanceCents(ledger,'cash')` (`consultation.ts:246-274`). All rejection arms return `state` unchanged (`:190-226`). `brief = trimmed.slice(0,500)` (`:237`) bounds payload.
- **Scheduler / Night caller.** `advanceConsultationNight` invoked in the always-on finance Night pass (`finance-system.ts:139`; `systems.ts:136-154,206-215`; `tick.ts:80-105`).
- **Persisted state + invariants.** `assertConsultationState` caps 24 and 6, unique ids, vocab checks (`invariants-extra.ts:1006-1044`) via hub `invariants.ts:133`. Note caps are duplicated as literals 24/6 instead of imported constants (NUT-007).
- **Observation / alert.** Pending alerts (`consultation.ts:348-369`) → `buildObservation` (`observe-views.ts:2147`). Reply notice emitted once because resolved records are skipped by `request.suggestion !== undefined` (`consultation.ts:293,326-330`).
- **Ledger / NAV settlement.** One balanced posting per accepted request (`consultation.ts:246-262`; `ledger.ts:132-191`); none on rejection or reply.
- **Exact source symbols / evidence class.** All `source-verified`. The prompt's constants and gates are `committed-artifact` intent (`lat.md/information-programs.md:55`).
- **Runtime status.** Not re-probed.

## Gaps

- NUT-005 (Medium): reply notice lacks an enabling tool; agent must know to call `manage_consultation status`.
- NUT-007 (Low): invariant caps are literal copies of engine constants rather than imports.

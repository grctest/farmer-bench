# Stage 3 — Best time to engage

**Bottom line:** The 5-night lag is real and arithmetic is correct, but the agent cannot see the lag before booking, there is no freshness check on the reply, and the lender gate does not read advice at all — so "request when books/basis are settled so the projection is not stale" is not an enforceable strategy. **Partially functional at best; the timing decision is cosmetic.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request` with `specialistId/topic/brief`; arrival day returned in `data.arrivalDay` **after** booking | `tools/registry/consultation.ts:31-57` (`:54-56`) | SV |
| Registration / availability predicate | Same single M/A/E entry; no phase lock tied to lender review window; no `available` predicate on cash/professional state | `tools/registry/consultation.ts:19-24`; `tools/registry.ts:498-517` | SV |
| Handler | Computes arrival from `state.clock` + `SPECIALISTS.accountant.lagDays`; returns `arrivalDay` but not `lagDays` or a deadline | `tools/registry/consultation.ts:39-56`; `engine/consultation.ts:227-230` | SV |
| Engine mutation | `addInfoDays({yearIndex, day}, 5)` → `arrivalYearIndex/arrivalDay` on the record; `briefQuality` from brief length | `engine/consultation.ts:227-232,233-245`; `engine/info-state.ts:185-205` | SV |
| Scheduler / Night caller | `advanceConsultationNight` resolves only when `now >= arrivalYearIndex*365+arrivalDay`; runs each Night | `engine/consultation.ts:289-297`; `engine/finance-system.ts:139` | SV |
| Persisted state + invariants | `arrivalDay` must be 1..365; rollover safe via `addInfoDays` | `engine/state/invariants-extra.ts:1029-1030`; `engine/info-state.ts:196-205` | SV |
| Observation / alert | `consultationAlerts` marks ready vs pending by comparing `now` to arrival; `CONSULT_REPLY_READY` notice on resolution. Lender review window constants exist but are **not** joined to any consultation alert | `engine/consultation.ts:348-369,333-343`; `engine/lender.ts:17-23,97-105` | SV |
| Ledger / NAV settlement | Fee posts at request tick regardless of when review window opens; reply carries no dated artifact to go stale | `engine/consultation.ts:246-274` | SV |
| Design intent | Prompt expects agent to see lag and filing deadline and advice freshness enforced; docs define lender review window day 1–30 and filing audit day 330 | `plan-prompt/contractors-13-accountant.md:49`; `engine/lender.ts:17-23`; `engine/compliance.ts:403` | CA/SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 5-day lag applied via `addInfoDays` | SV | `consultation.ts:227-230`, `info-state.ts:196-205` |
| Reply resolves on/after arrival absolute day | SV | `consultation.ts:289-297` |
| Lag is not discoverable before booking (only `arrivalDay` after) | SV | `tools/registry/consultation.ts:54-56` |
| No freshness predicate on consultation replies (`infoNotExpired` unused for consultations) | SV | `grep` of `infoNotExpired` callers; `consultation.ts` has no expiry field |
| Lender review window day 1–30 / due day 275 exists but is independent of consultations | SV | `lender.ts:17-23,97-105` |
| Advice delivered in window is read by the package gate | **Fails** | `lender.ts:85-94` reads a `filed` string list only |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night resolution runs |
| **Effective** | **Fail** | Timing has no effect because the advice has no consumer (F-01) |
| Observable/recoverable | Partial | Ready/pending alerts exist; no lag or deadline disclosure (F-02) |
| Settled/durable | Pass | — |
| Repeatable/economical | Fail | Staleness cannot be measured |

Related findings: **F-01**, **F-02**, **F-03**.

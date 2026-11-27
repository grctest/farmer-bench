# Stage 4 — Worst time to engage and lag consequences

**Bottom line:** The clock arithmetic is correct and no caller can backdate a reply or inject a completion day, but because the delivered advice has no consumer, "too late" and "too early" produce no different downstream outcome. **Mechanically sound, economically inert.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request`; schema keys are only `action`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question` — **no `day`, `arrivalDay`, `completionDay` or `clock` argument** | `tools/registry/consultation.ts:31-45`; `tools/input-schema-fallbacks.json` (`manage_consultation`) | SV |
| Registration / availability predicate | Declared phase `M/A/E`; no Night dispatch of `manage_consultation` (Night is non-interactive; reply resolved by engine Night pass) | `tools/registry/consultation.ts:24`; `engine/finance-system.ts:139` | SV |
| Handler | Passes `state.clock` (engine-owned) into `requestConsultation`; no caller-controlled date path | `tools/registry/consultation.ts:39-45` | SV |
| Engine mutation | `arrival = addInfoDays({yearIndex:clock.yearIndex, day:clock.day}, 5)`; `now = clock.yearIndex*365 + clock.day`; resolution blocked while `now < arrivalYearIndex*365+arrivalDay` | `engine/consultation.ts:227-230,289-297`; `engine/info-state.ts:196-205` | SV |
| Scheduler / Night caller | Night finance pass calls `advanceConsultationNight` once per tick; reply lands on the 5th eligible night, never earlier | `engine/finance-system.ts:86,139`; `engine/consultation.ts:282-345` | SV |
| Persisted state + invariants | `arrivalDay` constrained 1..365; `addInfoDays` rolls `yearIndex` over at day 365 so a request near year end is still valid | `engine/state/invariants-extra.ts:1029-1030`; `engine/info-state.ts:200-204` | SV |
| Observation / alert | `consultationAlerts` computes arrived by the same absolute-day compare; severity medium once arrived | `engine/consultation.ts:354-368` | SV |
| Ledger / NAV settlement | Fee charged at request even if the reply arrives after day 30 / after filing audit day 330; no refund branch | `engine/consultation.ts:224-226,246-274`; `engine/compliance.ts:403` | SV |
| Design intent | Prompt expects late/early engagement to be consequential and no backdating; lender review closes day 30, filing audit is day 330 | `plan-prompt/contractors-13-accountant.md:51`; `engine/lender.ts:17-23`; `engine/compliance.ts:403` | CA/SV |

## Timing arithmetic (SV-arith)

A request on day D resolves on night D+5 (absolute-day compare in `consultation.ts:289-297`). A request on day 26–30 therefore resolves on day 31–35, after `lenderReviewWindowOpen` closes at day 30 (`lender.ts:17-23,97-105`). A request after day 360 rolls into `yearIndex+1`. These are real arithmetic facts. However, since `lenderPackageStatus` reads only `lender_doc:` markers (`lender.ts:85-94,385-393`) and the reply carries no document marker, arriving on day 31 versus day 30 changes nothing downstream.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Night advances clock and resolves at exactly 5-night boundary | SV | `consultation.ts:289-297`, `finance-system.ts:139` |
| No caller-supplied completion day or backdate path | SV | fallback schema keys; handler passes `state.clock` |
| Year-boundary arrival remains invariant-valid | SV | `info-state.ts:196-205`, `invariants-extra.ts:1029-1030` |
| Late/early engagement has no observable economic consequence | SV-arith | no consumer of finance replies |
| No refund on too-late engagement | SV | `requestConsultation` has no refund branch |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night caller wired |
| **Effective** | **Fail** | Timing cannot change an outcome (F-01) |
| Observable/recoverable | Partial | No lag disclosed pre-booking (F-02); no refund (F-05) |
| Settled/durable | Pass | — |
| Repeatable/economical | Fail | — |

Related findings: **F-02**, **F-05**, **F-01**.

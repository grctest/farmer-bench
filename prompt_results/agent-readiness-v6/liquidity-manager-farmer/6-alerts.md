# Stage 6 — Alerts

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Surface | Producer | Ranking / truncation | Next tool named | File:symbol | Class | Gate verdict |
|---|---|---|---|---|---|---|
| Observation cash-flow alert | `buildObservation` views: 14d payables > cash ⇒ high `finance` alert `cash_flow:payable_wall` | severity-ranked in prompt projection; deadlines/notices bounded slices | `project_cash_flow` | `src/farmbench/engine/observe-views.ts:3583-3619` (`upcomingObligationItems(state,14)`) | source-verified | Partially — inherits overdue drop L34-H1 (alert may not fire for overdue-only walls) |
| Prompt alert selection | `selectPromptAlerts`: sort by `alertPriority` then id, dedupe keeping highest-severity row | bounded critical slice | enablingTool carried per alert | `src/farmbench/providers/prompt.ts#selectPromptAlerts` (275) | source-verified | Pass |
| Prompt truncation floor | `truncatePromptToFloor`: dropped critical alerts preserved (id/severity/message/enablingTool/deadline/data/requires), dropped warnings capped 8, nearest deadlines 8 | explicit `truncated:true` marker; returns null only if floor cannot hold payload | enablingTool preserved | `providers/prompt.ts#truncatePromptToFloor` (373) | source-verified | Pass — highest-severity cash warning is not dropped below floor |
| Visible tool curation | `visibleToolNames`: alert/deadline/notice enabling tools first (severity order), then expansion, 200-name cap | finance enabling tools (`project_cash_flow`, `get_credit_status`, `get_lender_status`, `borrow_operating_line`…) stay discoverable | — | `providers/prompt.ts#visibleToolNames` (322) | source-verified | Pass |
| Finance notices | `OVERDRAFT_DISTRESS` (credit.ts), `COVENANT_WAIVER`/`COVENANT_DEFAULT`/`OPERATING_LINE_FROZEN` (lender.ts), `CREDIT_DISBURSED` (finance.ts), `COLLATERAL_PLEDGED`/`LIEN_RELEASED` (finance-credit.ts) | newest-25 notices slice per lat finance parity note; unique notice ids via seq/`uniqueNoticeId` | messages name cure day / amounts; payoff path names `pay_off_lien` / `release_lien` | see Stage 4/5 symbols | source-verified | Partially — covenant notices carry no enablingTool field; agent must infer `get_lender_status` (Low, in L34-L2) |
| Rejection codes | handlers return specific codes (`LOAN_LIMIT_EXCEEDED`, `CREDIT_DENIED`, `DUPLICATE_CREDIT_REQUEST`, `LEAD_TIME_EXCEEDS_HORIZON`, `NOT_ELIGIBLE`, `PAYOFF_REQUIRED`, `SALE_REQUIRES_LIEN_RELEASE`, `MISSING_DOCUMENT`) with state unchanged; unknown codes become `HARNESS_ERROR` at dispatcher; invariant failures reject without commit | status mapping via `toolStatusForCode`; 3-strike phase lock per identical failing call (`LIMIT_REACHED` + recovery phase/tick) | most carry `enablingTool` in data | `runner/dispatcher.ts#invokeToolCore`; `tools/tool-codes.ts#canonicalToolCode` | source-verified | Pass, except `repay_operating_line` silent-cap OK (L34-M4) and `file_lender_package` MISSING_DOCUMENT without enablingTool (Stage 5) |
| `MAINTENANCE_DEFERRED`-style notices | upkeep/maintenance notices exist in machinery-system; finance analogues above | — | next tool in message | `engine/machinery-system.ts:2648` (grep hit) | source-verified | Pass for finance slice |

## Trace

`buildObservation` (engine/observe.ts:2965 → context/tail in observe-views.ts) computes the 14-day wall from the same `upcomingObligationItems` as the tools, derives `runwayDays` (first cumulative breach day) and `critical = total > cash`. The high-severity alert therefore cannot fire for a wall consisting solely of past-due items (L34-H1) — the exact case the persona most needs.

Truncation: contrary to the risk named in the prompt, current source explicitly preserves critical alerts through `truncatePromptToFloor` and ranks by priority in `selectPromptAlerts`/`visibleToolNames`. This is source-verified; runtime prompt bytes were not re-probed (no provider authorised).

Rejection non-destructiveness: handlers return the input `state` reference on rejection paths inspected (limits, denials except the intentional denial marker, validation); dispatcher invariant check rejects without assigning `session.run`. Batch calls restore session snapshot on any failure (`invokeBatch`).

## Gate verdict: Partially functional

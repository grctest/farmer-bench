# Stage 11 — Observation and the next enabling tool

**Verdict: partially functional.** A pending alert, a reply notice and a status tool exist, but `buildObservation` does not disclose reply day, budget used, brief quality, conflict flag or suggestion; the `CONSULT_REPLY_READY` notice has no enabling tool; and the observation never names a concrete next feed action.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `buildObservation` discloses pending consult | `consultationAlerts` wired into `observe-views.ts:2147`; producer at `consultation.ts:348-369` | source-verified | Observable | Pass |
| Discloses reply day / budget used / brief quality / conflict / suggestion | Alerts carry only `id`, specialist id and pending/arrived text (`consultation.ts:360-367`); `briefQuality` and `conflictOfInterest` appear only in `manage_consultation status` (`tools/registry/consultation.ts:70-80`) | source-verified | Observable | Fail (NUT-005) |
| `CONSULT_REPLY_READY` notice published and observable | `consultation.ts:333-343`; notices projected at `observe-views.ts:2212-2237` | source-verified | Observable | Pass |
| Notice names next enabling tool | `NOTICE_TOOL_BY_CODE` has no `CONSULT_REPLY_READY` entry (`observe-alerts.ts:1495-1547`); `noticeEnablingTool` returns undefined (`:1550-1556`) | source-verified | Observable+recoverable | Fail |
| Suggestion in closed vocabulary | `CONSULT_SUGGESTIONS` (`consultation.ts:111-119`); invariant checks membership (`invariants-extra.ts:1033-1036`) | source-verified | Observable | Pass |
| Low confidence or conflict drives `seek_second_opinion` | `consultation.ts:319-322` | source-verified | Effective | Pass |
| Observation names concrete next feed action | No—consult alerts name no ration tool; `manage_consultation status` returns suggestion only | source-verified | Observable+recoverable | Fail (NUT-001) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'status'` is the only rich read: returns `specialists` and per-request `id`, `specialistId`, `topic`, `brief`, `arrivalYearIndex`, `arrivalDay`, `confidence`, `suggestion`, `conflictOfInterest` (`tools/registry/consultation.ts:64-83`). Schema admits only `action|verb|...` keys (`tools/registry.ts:243-256`).
- **Registration / availability predicate.** Status is part of the same M/A/E tool (`tools/registry/consultation.ts:22-24`); no read-only flag is set, so `toolViewFor` marks it `agentSafe` and not `readOnly` (`tools/registry.ts:539-557`).
- **Handler.** `status` returns unchanged state with projected data (`tools/registry/consultation.ts:64-83`).
- **Engine mutation.** None. `buildObservation` is a reporting pass (`lat.md/simulation.md:17`, committed-artifact), with consultation alerts injected at `observe-views.ts:2147`.
- **Scheduler / Night caller.** Reply resolution and notice emission at `finance-system.ts:139` → `consultation.ts:331-344`; observation rebuilt per round by the provider loop (`lat.md/tools.md:24`, committed-artifact).
- **Persisted state + invariants.** Notice ids `NOTICE-CONSULT-CONSULT-<y>-<d>-<n>` are unique per request (`consultation.ts:336`); notices are capped in observation with actionable-first retention (`observe-views.ts:2225-2237`). Because `CONSULT_REPLY_READY` is passive, it can be dropped when notice volume is high.
- **Observation / alert.** Alert severity is `low` before arrival and `medium` after (`consultation.ts:366`); resolved requests are filtered out (`:355`), so after resolution the only signal is the passive notice.
- **Ledger / NAV settlement.** No settlement interaction in observation.
- **Exact source symbols / evidence class.** All `source-verified`; "enabling tools lead the prompt surface under truncation" is `committed-artifact` (`lat.md/remediation-state.md:21`) but does not apply to this notice code.
- **Runtime status.** Not re-probed.

## Gaps

- NUT-005 (Medium): extend `consultationAlerts` to carry `arrivalDay`, `conflictOfInterest`, `briefQuality`, budget used and a `manage_consultation` enabling tool; map `CONSULT_REPLY_READY` → `manage_consultation` in `NOTICE_TOOL_BY_CODE`.
- NUT-001 (Critical): no concrete next feed action is named because no such action is coupled to the advice.

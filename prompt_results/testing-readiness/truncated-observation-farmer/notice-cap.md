# Notice cap

**Verdict: PARTIAL (newest-first, not severity-first).** The 25-notice cap keeps the newest rows, which differs from the prompt's "prioritise severity, not insertion order" expectation; the design docs explicitly describe the newest-25 policy.

## Design intent

[[lat.md/remediation-state.md#Agent observability]]: "Notices are capped at the newest 25." The testing prompt expects "the 25-notice cap must prioritise severity, not insertion order."

## Source trace (source-verified)

- `src/farmbench/providers/prompt.ts:481-486` trim step `notices`: when `value.notices.length > 25`, returns `{ ...value, notices: value.notices.slice(-25) }` — the last 25 by array order, i.e. newest insertion.
- `src/farmbench/providers/prompt.ts:278-280` the tool-name slice does walk notices for enabling tools, so a tool named by a dropped notice can still be front-loaded if another surviving item names it.
- `src/farmbench/engine/observe.ts#buildObservation` publishes notices as a compact array; `src/farmbench/runner/observability.ts:185` `applyObservability` can drop whole records at `missing` fidelity, but that is a separate policy.
- `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` reserves 1,200 of 2,000 preview chars for deadlines/alerts ([[lat.md/remediation-state.md#Agent observability]]), which protects critical tool-result fields but not the notice trim order.

## Observed state changes / rejection codes (source-derived)

- Flooding with >25 notices: only the last 25 survive in the prompt; an older high-severity notice can be dropped while a newer low-severity one remains. The drop is not counted or reported (unlike alerts at `:656`).
- Canonical `state.notices` is untouched; the agent's view is truncated only.
- No rejection code is emitted; the divergence is in perception, not settlement.

## Assessment

The code matches the docs (newest 25) but not the testing prompt's severity expectation. This is a genuine specification/implementation divergence to report, not a silent critical-alert drop because the alert channel is separately severity-ranked. Medium finding TO-1.

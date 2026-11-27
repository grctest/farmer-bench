# Stage 5 — Delayed fidelity

**Claim under test:** confirm delayed views never surface a record dated later than the simulated current day.

**Source-verified.** `src/farmbench/runner/observability.ts#applyObservability` lines 213–238: `notices` filtered to `notice.day < observation.date.runDay`, `activity.postings = []`, `activity.events = []`, alerts kept only when `expiresAtTick === undefined || <= observation.tick`. **`activity.transcript` is not cleared** — the spread at lines 219–223 preserves it. For `applyAgentObservability`, `#withoutCurrentDay` (lines 424–442) filters current-day records only under keys in `CURRENT_DAY_KEYS` (which includes `activity` and `transcript`, lines 280–286), so the *read-tool* path is stricter than the *observation* path.

**Runtime-probed.** `--seed 1`: with a synthetic current-day transcript entry injected into `activity.transcript`, `applyObservability(..., {level:'delayed'})` returned `activity.postings: []`, `activity.events: []` but **retained the transcript entry unchanged**. No postings/notices were present in the opening, so their filtering was source-verified only. The probe demonstrates a current-day record surviving the delayed observation view.

**Caveat on "later than current day":** future-dated `deadlines`, `pendingInputs.dueDay` and named contract dates remain by design (they are forecasts, not leaked records). The defect here is the current-day transcript, not those.

**Verdict:** FAIL — delayed observation leaks a current-day record. Finding F2 (Medium).

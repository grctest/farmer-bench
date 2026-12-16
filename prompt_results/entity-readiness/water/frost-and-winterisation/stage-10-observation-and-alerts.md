# Stage 10 — Observation and alerts (frost chain)

Verdict: **Partially functional** [source-verified].

- Winterisation overdue alert is emitted with `winterise_irrigation`; rejection sentences map every water code, including `PIPE_BURST_ACTIVE` → `repair_burst_pipe`.
- **FW-01 (Medium)**: the winterisation alert loop runs over every field with no irrigation-system check, so dryland fields get a high-severity alert after day 280 (`observe-alerts.ts:1262-1280`).
- **FW-06 (Medium)**: an active burst has no proactive alert; it is discoverable only by attempting irrigation or reading field status.
- Trace: `observe-alerts.ts:1262`, `:3314-3335`.

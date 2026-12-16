# Feed disaster aid (`feed_disaster`) entity audit

- Prompt: `prompts/plan-prompt/program-06-feed-disaster-aid.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the event-linked claim, documents, 30-day notice, 45-day lag, per-event dedupe and capped pool are real and state-bound, but a re-filed document set can launder the notice clock, and the per-event cap/dedupe can be bypassed by varying the optional field id.

- Technical support: one High notice-laundering defect, one High cap-bypass defect, plus Medium observability and acreage-authority gaps.
- Economic result: not established; feed rate is 12,000c/acre provisional (`disaster-aid.ts:23-28`) and no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Program identity | Pass | [stage-1-program-identity.md](stage-1-program-identity.md) |
| 2 | Loss authority | Partial | [stage-2-loss-authority.md](stage-2-loss-authority.md) |
| 3 | Documents and notice | Partial | [stage-3-documents-and-notice.md](stage-3-documents-and-notice.md) |
| 4 | Lag and dedupe | Partial | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) |
| 5 | Payment and cap | Partial | [stage-5-payment-and-cap.md](stage-5-payment-and-cap.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

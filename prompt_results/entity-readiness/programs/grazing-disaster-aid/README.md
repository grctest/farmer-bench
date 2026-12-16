# Grazing disaster aid (`grazing_disaster`) entity audit

- Prompt: `prompts/plan-prompt/program-07-grazing-disaster-aid.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — grazing has its own rate (`6,000c/acre`) and pool (`1,500,000c`), shares the event-linked claim and Night receipt path with feed aid, but the same loss can be recovered under both aid kinds and under insurance, and the notice clock can be laundered by re-filing.

- Technical support: event linkage, documents, lag and dedupe exist; stacking is not bounded.
- Economic result: not established; provisional rate and no fixed-seed run.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Program identity | Pass | [stage-1-program-identity.md](stage-1-program-identity.md) |
| 2 | Event authority | Partial | [stage-2-event-authority.md](stage-2-event-authority.md) |
| 3 | Evidence | Partial | [stage-3-evidence.md](stage-3-evidence.md) |
| 4 | Lag and dedupe | Partial | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) |
| 5 | Payment and stacking | Partial | [stage-5-payment-and-stacking.md](stage-5-payment-and-stacking.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

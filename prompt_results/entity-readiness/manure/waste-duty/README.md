# Waste duty (`waste duty`) entity audit

- Prompt: `prompts/plan-prompt/manure-06-waste-duty.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the eleven duty kinds, 7-day collection clock, 24h spill containment, 14-day notice with a daily fine, 24–72h dead-stock window, Night liability accrual and seeded inspection are live; but the pollution rider the liability helper supports is not obtainable in play and duties are not a storage kind.

- Technical support: core loop present; Medium rider gap plus Low collection-cadence and cap-drift notes.
- Economic result: not established; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

# Manure stockpile (`stockpile`) entity audit

- Prompt: `prompts/plan-prompt/manure-03-manure-stockpile.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the stockpile registers at 0.4c/kg capacity, participates in the shared Night fill/mass balance, hauls and composts, and carries the lowest overflow fine (8,000c); the same Low readout/invariant gaps remain.

- Technical support: core loop present; Low findings only.
- Economic result: not established; no fixed-seed run was executed.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

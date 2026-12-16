# Postharvest lines entity audit

- Prompt: `prompts/plan-prompt/processing-06-postharvest-lines.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the four lines plus the florist bench are buildable, capacity-bounded, source-graded, and their graded lots carry a dated shelf life with a Night write-down; but the line mints its value premium into income at processing time and several guards share one ambiguous code.

- Technical support: core loop present; Medium booking/readout gaps, no Critical defect found.
- Economic result: not established. `wash_pack` posts an 18% value premium at 0.8 min/kg labour and 1c/kg energy on 1,200,000c capital; no fixed-seed run was executed.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

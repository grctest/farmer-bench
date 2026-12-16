# Flower grading line entity audit

- Prompt: `prompts/plan-prompt/processing-07-flower-grading-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — a florist grading bench exists, but as a **postharvest** line (`POSTHARVEST_LINES.flower_grading`), not the intended value-added `PROCESSING_LINES` entry; bouquet assembly is a separate buildable line rather than a step of grading.

- Technical support: grading, source-derived grade preservation, capacity and dated shelf life work; cooling/packing and the bouquet-as-step are not part of the bench.
- Economic result: not established. The bench is 350,000c capital, 12 min/kg labour, 2c/kg energy and a 15% value premium; no fixed-seed run was executed.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

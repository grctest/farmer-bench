# Compost windrow entity audit

- Prompt: `prompts/plan-prompt/manure-04-compost-windrow.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — windrows are bounded, turn/cure-gated, and finished compost returns nutrients through the shared amendment path; but turn labour is not paid until cure (and never if the pile is never cured), windrows are a separate collection rather than a `MANURE_STORAGE_KINDS` entry, and there is no dated late-turn penalty.

- Technical support: core loop present; one Medium labour-settlement defect and Low drift.
- Economic result: not established; 0.55 finished share of feedstock and 1.5h/turn + 2h cure at the loaded wage; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

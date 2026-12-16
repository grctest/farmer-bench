# Manure pit (`pit`) entity audit

- Prompt: `prompts/plan-prompt/manure-01-manure-pit.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the pit registers at a priced capacity, fills from the single herd pool each Night, pays a kind-specific overflow fine, hauls/composts/returns nutrients through the shared soil writer, and is validated by invariants; but the fill/days-to-full is not readable from field scouting and the invariant hardcodes collection caps.

- Technical support: core loop present; Low readout and invariant-drift findings only.
- Economic result: not established. Registration is 1.2c/kg of capacity; no fixed-seed run was executed.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

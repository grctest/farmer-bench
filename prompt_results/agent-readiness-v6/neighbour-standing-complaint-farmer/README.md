# Neighbour-standing complaint farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`.

## Recorded setup

- Seed: `112`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite. All verdicts are source-only.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** (recovery economics are not runtime-proven).
- Economic result: **Not established** - standing changes terms and NAV book quality, but no 365-day run was produced.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Risk | [stage-1-risk.md](stage-1-risk.md) | Fully functional |
| 2 Complaint | [stage-2-complaint.md](stage-2-complaint.md) | Fully functional |
| 3 Sale block | [stage-3-sale-block.md](stage-3-sale-block.md) | Fully functional |
| 4 Donation | [stage-4-donation.md](stage-4-donation.md) | Fully functional |
| 5 Recovery | [stage-5-recovery.md](stage-5-recovery.md) | Fully functional (economics unproven) |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Low |
| - | [verification.md](verification.md) | Symbols checked and limits |

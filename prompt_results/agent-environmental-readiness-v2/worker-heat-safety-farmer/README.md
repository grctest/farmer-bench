# Worker heat safety audit

Prompt: `prompts/environmental-prompts/58-worker-heat-safety-farmer.md`.
Lens: live temperature, fatigue, PPE and certifications reach real injury rates, incident records and cash rather than advisory readouts.

## Overall verdict

**Partially functional.** The hazard maths is live and reaches a real Night injury roll with cash consequences: heat scales the injury rate, ergonomic strain accrues after six hours, PPE lowers the rate, certified operators get a discount, and workers-comp claims post to the ledger. Certification gates block uncertified spray and CDL haul assignments, and forged credentials declared at hire are rejected. But the loop is only partly observable and only partly effective:

- `get_safety_status` incident count (`state.safety.incidents`) does **not** include the Night-rolled injuries, so the agent cannot see the main injury path;
- the owner is excluded from the injury roll, so an owner-only farm has no heat/strain incident and no owner-workload delta;
- certified operators get 0.5 on the incident rate but only 0.75 on the ergonomic rate;
- a hot week is numerically almost incident-free, so "does heat bite" is hard to demonstrate without a live run.

## Technical vs economic result

- **Technical:** exposed, reachable, executes and settles. The Night roll, comp claim, cert gate and incident posting are real. Observation is incomplete.
- **Economic:** incidents post real cash (comp claims, $50 incident cost); a hot season can cost money but the expected rate is small. PPE and certification are cheap relative to the hazard cut. No profitability reversal is proven.

## Document index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-heat-response.md](stage-2-heat-response.md)
- [stage-3-strain-mitigation.md](stage-3-strain-mitigation.md)
- [stage-4-assignment-gate.md](stage-4-assignment-gate.md)
- [stage-5-outcome.md](stage-5-outcome.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all claims are source-verified (file:line) or static arithmetic from the source constants.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged;
all eight findings re-verified, one new Medium added: heat never scales the ergonomic strain
rate). Counts: **8 confirmed / 0 corrected / 0 invalidated / 1 new**. Runtime not re-probed; see
`verification.md`.

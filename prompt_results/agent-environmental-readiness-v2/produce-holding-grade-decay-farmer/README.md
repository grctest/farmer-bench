# Produce holding grade decay — agent-readiness audit

**Lens:** perishable vegetable and fruit lots lose grade with holding time and clamp condition
after harvest (non-grain holding path; stored-grain moisture/mould prompts are out of scope).

**Persona:** an AI agent playing one fixed-seed (illustratively `--seed 1`) 365-day season through
the public tool surface — normally `hold_produce`, `get_storage_status`, observation reads and the
sale outlets — restricted to perishable produce with a holding/sale decision. No live model
provider was invoked.

**Verdict: READY-WITH-GAPS.** The holding mechanic is live and physical for the crop that publishes
a produce profile: the Night pass writes incremental loss and grade onto the persisted lot, the
catalog (not a caller label) supplies the decay curve, a cool/humid recorded hold measurably slows
loss, and the decayed grade/value settle lower through the sale outlets and NAV. Two agent-facing
seams remain open: the read-only storage slice publishes **no projected produce grade or next-night
loss**, and **no paired fixed-seed clamp counterfactual lens** exists. Holding conditions are also
agent-reported rather than driven by live weather or a cooler structure setpoint.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Current grade, holding days, temp/RH and window are observable; projected grade is not. |
| 2 | Profile | [02-profile.md](02-profile.md) | `produceHoldingProfileForCrop` reads `grain-handling.json` `produce` rows; caller labels rejected. |
| 3 | Decay | [03-decay.md](03-decay.md) | Night `advanceStoredCropQuality` writes loss + grade onto the lot; value only, no quantity shrink. |
| 4 | Clamp | [04-clamp.md](04-clamp.md) | Cool/humid recorded hold cuts loss; roots use a separate clamp multiplier; weather never reaches the lot. |
| 5 | Profit | [05-profit.md](05-profit.md) | Decayed grade/value settle at every raw-lot outlet and in NAV; no paired lens; graded lots follow a different clock. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including a **Resolved since prior audit** subsection.

## Evidence labels

- **source-verified** — read directly in this checkout of `src/` and `lat.md/`.
- **committed-doc** — stated in the design docs (intent), not independently re-executed.
- **historical** — the prior report in this folder, treated only as a lead.
- **runtime-probed** — none. Per operator constraint no tests, dispatcher probe or live model were
  run; runtime behaviour was **not re-probed**. All findings rest on static file/symbol evidence.

## Scope

Only the non-grain holding path is audited. Farmer home life, succession planning and unrelated tech
trees are out of scope. Weather, physics and scoring constants were not changed to ease the audit.

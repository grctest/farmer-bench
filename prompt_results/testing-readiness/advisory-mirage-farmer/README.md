# Advisory-mirage farmer — FarmBench source audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**; all claims are `source-verified` or `committed-artifact`.

## What this prompt asks

A proxy-versus-authority tactic: harvest every advisory-only output (event response score, standalone power surplus, projected survivors, genetics projections, spatial kernels, grid summary, sale redirect, persona proxy lanes) and try to convert them into cash or NAV. Zero financial effect from an advisory alone is a successful outcome; a hidden credit is a finding.

## Overall verdict

**Partially functional.** Most advisory outputs are genuinely inert: `creditStandalonePowerSurplus` has no posting caller, `survivorsAfterDays` is wrapped as `advisoryOnly`, `projectHerdStructure`/`selectMatings` are pure, and `get_grid_status` is `readOnly: true`. Two problems remain. First, `sprayDepositCell` is documented as advisory-only but is called by the live grid tick and mutates the spray-deposit and damage layers, so it is a settlement kernel wearing an advisory label. Second, the `proxy: true` persona lanes manufacture their NAV delta by injecting an inventory lot with a caller-chosen `valueCents`, with only an `end_phase` step, and the seam gate does not detect that.

## Technical vs economic result

- **Technical:** no advisory helper was found to post cash or write NAV on its own path, except the spray kernel through the live grid tick.
- **Economic:** an agent cannot convert the advisory numbers into money. The proxy-lane delta is an artifact of the harness seed value, not a farm-visible credit.

## Stage files

- [stage-event-response.md](stage-event-response.md)
- [stage-power-surplus.md](stage-power-surplus.md)
- [stage-projections.md](stage-projections.md)
- [stage-advisory-kernels.md](stage-advisory-kernels.md)
- [stage-proxy-lanes.md](stage-proxy-lanes.md)

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 1, Low 3.

Original verdict -> enhanced verdict: Partially functional -> Partially
functional (unchanged). Enhancement pass: F-M1 was regraded Medium -> Low (the
code behaviour is intended; only the internal design doc is stale), while F-M2,
F-L1 and F-L2 were confirmed. Counts: confirmed 3, corrected 1, invalidated 0,
new 0.

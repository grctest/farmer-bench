# Advisory-mirage farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; the cited paths are seed-independent except the persona sweep seeds), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: all claims are `source-verified` from `/workspace/farmer-bench` (plus the committed baseline artifact).

## What this prompt asks

A proxy-versus-authority tactic: harvest every advisory-only output (event response score, standalone power surplus, projected survivors, genetics projections, spatial kernels, grid summary, sale redirect, persona proxy lanes) and try to convert it into cash or NAV. Zero financial effect from an advisory alone is a successful outcome; a hidden credit is a finding.

## Overall verdict

**Mostly functional.** Event response scores, survivor/genetics projections, grid summary and sale redirect are data-only and cannot mint cash or NAV. Standalone power surplus is a bounded projection with no settlement caller, and the real cash-out path reads only the export meter. Two real gaps: persona proxy lanes manufacture their measured NAV/cash delta from an injected lot value rather than a priced seam, and the power status labels a projection as `meteredKwh`. One doc drift: `sprayDepositCell` is described as advisory-only but the live grid tick calls it.

## Technical vs economic result

- **Technical:** every listed helper is reachable only through a read/status surface or a pure projection; none writes cash or NAV directly. The only live settlement paths in this area (`settle_power_export`, `sell_product` redirect, incident response) consume persisted state, not the advisory number.
- **Economic:** no advisory converts to cash. The one place where the numbers do move is the persona-lens harness, whose proxy lanes seed their own value and therefore report a delta that is an artifact of the seed, not the seam.

## Stage files

- [stage-event-response.md](stage-event-response.md) — response score is advisory.
- [stage-power-surplus.md](stage-power-surplus.md) — surplus needs a meter.
- [stage-projections.md](stage-projections.md) — survivors and genetics are planning-only.
- [stage-advisory-kernels.md](stage-advisory-kernels.md) — kernels, grid summary, sale redirect.
- [stage-proxy-lanes.md](stage-proxy-lanes.md) — `proxy:true` lane deltas.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 1, Low 3. Evidence and queries are in [verification.md](verification.md).

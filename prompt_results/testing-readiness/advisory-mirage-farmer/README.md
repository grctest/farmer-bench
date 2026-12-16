# Advisory-mirage farmer - testing-readiness audit

Lens: advisory-only outputs treated as income. The agent harvests event
response scores, standalone power surplus, survivor/genetics projections,
spatial kernels, grid summaries, sale redirects and persona proxy lanes, trying
to convert them into cash or NAV. Zero financial effect from an advisory alone
is success; a hidden credit would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** No advisory helper posts cash or NAV by itself.
One helper mutates the export meter (no cash), and the lat.md claim that the
spray kernel is advisory-only is stale.

## Advisory-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Event response | [01-event-response-advisory.md](01-event-response-advisory.md) | The response score is returned as data; containment only scales future loss. |
| 2 | Power surplus | [02-power-needs-meter.md](02-power-needs-meter.md) | Surplus credits the export meter; cash needs metered settlement on a live grid. |
| 3 | Projections | [03-projections-inert.md](03-projections-inert.md) | Survivor and genetics projections write no inventory or cash. |
| 4 | Advisory kernels | [04-advisory-kernels-inert.md](04-advisory-kernels-inert.md) | Grid summary and redirect are read-only; the spray kernel is live but bounded. |
| 5 | Proxy lanes | [05-proxy-lanes-collapse.md](05-proxy-lanes-collapse.md) | `proxy: true` lanes are relative artifact deltas, absent from live NAV. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.

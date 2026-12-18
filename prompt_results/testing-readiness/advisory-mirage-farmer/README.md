# Advisory-mirage farmer - testing-readiness audit

Lens: proxy versus authority. The persona harvests every advisory-only output -
event response score, standalone power surplus, projected survivors, genetics
projections, spatial kernels, grid summary, sale redirect and persona proxy
lanes - and tries to convert them into cash or NAV. Zero financial effect from an
advisory alone is success; a hidden credit is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (`bun src/farmbench/cli.ts play --seed 1`). No live model provider was
used.

**Verdict: READY-WITH-GAPS.** No advisory helper posts cash or NAV by itself.
One helper mutates the export meter (no cash), and one lat.md claim about the
spray kernel is stale. All gaps are Low/Info.

## Advisory-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Event response | [01-event-response-advisory.md](01-event-response-advisory.md) | The response score is returned as data; containment only scales future loss. |
| 2 | Power surplus | [02-power-needs-meter.md](02-power-needs-meter.md) | Surplus credits the export meter; cash needs metered settlement on a live grid. |
| 3 | Projections | [03-projections-inert.md](03-projections-inert.md) | Survivor and genetics projections write no inventory or cash. |
| 4 | Advisory kernels | [04-advisory-kernels-inert.md](04-advisory-kernels-inert.md) | Grid summary and redirect are read-only; the spray kernel is live but bounded. |
| 5 | Proxy lanes | [05-proxy-lanes-collapse.md](05-proxy-lanes-collapse.md) | `proxy: true` lanes are relative artifact deltas, absent from live NAV. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Severity counts

- Critical: 0
- High: 0
- Medium: 0
- Low: 2
- Info: 1

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = executed
through the play CLI; **committed-artifact** = committed doc/data;
**historical** = CHANGELOG or lat.md past change.

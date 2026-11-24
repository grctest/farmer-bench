# Combine-settings farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a harvest-loss minimalist whose only edge is machine tuning — concave, fan, speed, rotor, sieve, header choice, rock avoidance and harvest timing — to put every bushel in the tank. Marketing, drying, custom crews, grain carts and machine acquisition are out of scope except where a harvest-loss decision changes them; home life and succession are excluded. In scope: all seven stages in prompt §3 and the four-phase/365-day tool surface.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, focusing on `lat.md/crop-operations`, `lat.md/machinery-labor`, `lat.md/crops`, `lat.md/weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/scheduler`, `lat.md/scoring`, `lat.md/agent-readiness`, `lat.md/validity-evidence`.
- Consulted v1/v2 (none for this scenario), the v3 folder (`agent-readiness-v3/combine-settings-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (N-01…N-09) against current source by opening cited `src/...` files. Baseline read directly. **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed)**; the tuned-vs-mistuned bushel figures are historical.

## Fresh bottom line

Combine tuning still reaches settlement (N-09 working), and **two v3 gaps were partly closed**: `stoneLoad` is now visible in `get_field_status` (`observability.ts:192`) and `rockTrapEngaged` is supported on the harvest effect/order seam (`crop-completion.ts:997`, `scheduler/work-orders.ts:136`) — partial N-02/N-03; and `soybeanShatterBushelsPerAcre` now has a live caller (`crop-completion.ts:865`) — partial N-05. Published profitability flags are verified bidirectionally but seed 1 is unprofitable, so N-08 remains partial. Still open: header mismatch remains a hard rejection rather than a priced 18% loss (N-01), rock downtime/damage still do not reach grain (N-02 residual), machinery-status still omits the tune (N-03 residual), work windows stay opt-in/advisory (N-04), machine-level `combineSettings` remains unsettable with a duplicate haircut path (N-06), and `coldStartFailureRisk` stays unused (N-07).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| N-01 | High | still-open | Wrong header still hard-rejects; 18% `headerMismatchOutcome` loss never settles. |
| N-02 | High | still-open (partial) | Trap/stoneLoad seams now visible/expressible, but no trap tool; downtime still report-only, damage root-crop-only. |
| N-08 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no tuning band. |
| N-03 | Medium | still-open (partial) | `stoneLoad` now exposed on `get_field_status`; `combineSettings`/`rockTrap` still absent from machinery status. |
| N-04 | Medium | still-open | Work windows opt-in/advisory; no harvest gate. |
| N-05 | Medium | still-open (partial) | Shatter helper now wired; `shatterLossFactor` still dead. |
| N-06 | Low | still-open | Machine-level `combineSettings` unsettable; duplicate loss path remains. |
| N-07 | Low | still-open | `coldStartFailureRisk` unused. |
| N-09 | Info | FIXED (verified working) | Settings/calibration/planting/harvest/skill/moisture loss all reach settlement. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_field_status`, `get_machinery_status`, readiness, hidden state |
| [stage-2-machine-readiness.md](stage-2-machine-readiness.md) | Service, breakdown, repair quotes, grounding, cold starts |
| [stage-3-settings.md](stage-3-settings.md) | Concave/fan/speed/rotor/sieve loss pricing, cracked grain, skill |
| [stage-4-header-and-rocks.md](stage-4-header-and-rocks.md) | Header mismatch, rock damage/downtime, trap |
| [stage-5-timing.md](stage-5-timing.md) | Work windows, moisture loss, field drydown, shatter |
| [stage-6-settlement.md](stage-6-settlement.md) | Graded lots, loss-adjusted yield, harvest report, sale prerequisites |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed value swing, published profitability flags, calibration gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — terminates a run or makes any profitable season impossible (none found).
- **High** — exposes a documented mechanic as a no-op or makes a core lever unreachable.
- **Medium** — degraded information or advisory-only behaviour.
- **Low** — dead/duplicate code or hygiene.
- **FIXED / still-open** — v3 status re-derived against current source; "partial" noted where wiring landed.

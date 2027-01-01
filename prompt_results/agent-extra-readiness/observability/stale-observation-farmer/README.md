# The stale-observation farmer — audit report

Audit of FarmBench for one narrow systems lens: **the agent can distinguish
fresh from stale readings before acting**, end-to-end through the public tool
surface and the 365-day season.

- Prompt: `prompts/extra-prompts/observability/09-stale-observation-farmer.md`
- Tree audited: current checkout, re-derived 2026-12-29
- Method: `lat.md` design docs (focus: `information-programs.md#Information
  dating`, `crops.md#Precision imagery and decision support`) + current `src/`
  trace with live-caller chains + fixed-seed `--seed 1` dispatcher probes
  (short live day loop + clock-injected seed-1 state copies) + the committed
  seed-1 reference artifact.

## Post-fix verdict (2026-12-31)

**Pass — all originally flagged findings are implemented and verified, or
verified reachable.** The public imagery surface now carries the recovery tool
and reason on stale rejections and insufficient-cash refusals, sequential
same-phase orders draw independent readings, legacy wrapped expiries resolve
into the next crop year, `NO_MANAGEMENT_ZONES` is verified reachable on
invariant-valid unzoned fields (via land-auction fields), and the seed-1
reference artifact includes an `imagery_freshness_lifecycle` mechanic scenario.
No partial states or follow-ups remain. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Audit verdict (at audit time)

**Conditional pass — staleness detection is live, correctly timed, observable
and decision-relevant; one registry wiring defect strips the enabling-tool hint
from a rejected prescription.**

What works:

- `order_imagery`, `apply_imagery_prescription` and `get_imagery_status` are
  registered, provider-visible and dispatch `OK` on a fresh seed-1 run
  (`probe-01`).
- `infoNotExpired` is inclusive at the expiry day and cross-year-aware;
  `offsetInfoDays` accepts signed offsets and clamps at absolute day zero
  (`probe-02`).
- An imagery order's validity is derived from its ordered date and the
  product's revisit band (`satellite_ndvi` day 1 → `validUntilDay` 15,
  `daysToExpiry` 14) (`probe-01`, `probe-02`).
- `imageryAlerts` fires **before** expiry (2-day lead), at expiry, and after
  expiry with a severity bump from `low` to `medium`; every alert carries
  `enablingTool: order_imagery` (`probe-03`, `probe-06` live loop).
- The field observation slice and `get_imagery_status` both publish `fresh`,
  `daysToExpiry`, `expiresAt` and the enabling tool (`apply_imagery_prescription`
  when fresh, `order_imagery` when stale) (`probe-01`, `probe-03`).
- `sensorNoiseMultiplier` has live callers (`weatherSensorMultiplier` inside
  `orderImagery`, plus scouting/forecast paths); a `farm_weather_station`
  raises satellite confidence from 0.808 to 0.904 and shrinks the noise draw;
  the sensor expires inclusively at its expiry day (`probe-05`).
- A fresh reading drives a real state mutation: `apply_imagery_prescription`
  writes per-zone `variableIrrigation` factors, debits 45,000 cents through the
  ledger, and `settleVariableIrrigation` applies those factors per zone
  (`probe-04`). A stale reading is refused with `PRECONDITION_FAILED`
  (`probe-03`).

What is broken or missing for an agent:

- `apply_imagery_prescription`'s tool wrapper returns only `{ orderId }` on
  rejection, dropping the engine's `reason` and `enablingTool: order_imagery`
  (and the `soil_test` hint on the unzoned branch). The agent sees
  `PRECONDITION_FAILED` with no recovery tool (`probe-03`, **F1**).
- Re-ordering the same product on the same field in the same phase returns the
  identical reading (the noise draw omits the product/order index), so a second
  purchase in a phase buys the same numbers (`probe-05`, **F2**).
- `NO_MANAGEMENT_ZONES` is unreachable in the shipped single mode: state
  invariants require 1..6 zones on every field that has a zone seam and the
  opening scenario materialises two zones, so the documented `soil_test`
  enabling path can never fire in a live run (`probe-04`, **F3**).
- `imageryExpiry` / `imageryFresh` / `imageryDaysToExpiry` / `imageryAlerts` /
  `orderImagery` / `applyImageryPrescription` / `infoNotExpired` /
  `offsetInfoDays` all have live callers — no zero-caller helper was found.
- The committed seed-1 reference artifact has no imagery/sensor mechanic
  scenario, so there is no year-scale reference trace for freshness (`probe-07`,
  **F6**).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol fixes.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | docs + engine/tool live-caller chains with file/symbol/line references |
| `runtime-probed-seed1` | fresh `--seed 1` dispatcher calls (`probe-01`, `probe-02`, `probe-04`, `probe-05`, `probe-06`, `probe-07`) |
| `time-injected-seed1-state` | seed-1 state with an injected clock `day` (documented in [verification.md](verification.md)) (`probe-03`, `probe-07`) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` seed-1 attempt for year-scale context |

## Report contents

- [01-tool-exposure.md](01-tool-exposure.md) — are the imagery tools registered, routed and callable?
- [02-date-arithmetic.md](02-date-arithmetic.md) — `infoNotExpired` and `offsetInfoDays` and the 365-day algebra
- [03-reading-validity.md](03-reading-validity.md) — how `validUntilDay` is derived and stored
- [04-stale-alert-timing.md](04-stale-alert-timing.md) — when `imageryAlerts` fires and with what severity
- [05-enabling-tool.md](05-enabling-tool.md) — is the refresh/apply tool named on every stale surface
- [06-sensor-noise.md](06-sensor-noise.md) — does the noise model reach an installed sensor and the reading's confidence
- [07-action.md](07-action.md) — can the agent refresh or apply a fresh reading and settle it
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — year-scale evidence, or cosmetic
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [verification.md](verification.md) — probes, anchors, evidence classes and the 365-day limitation

## Probe inventory

All probe scripts and captured outputs live under
`prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/`
(`*.seed1.ts` / `*.seed1.out`). Every probe pins `seed = '1'`. No live model
provider was called.

Still-open / high-signal items at audit time: **F1** (rejection envelope drops
enabling tool), **F2** (same-phase re-order correlation), **F3** (unreachable
`NO_MANAGEMENT_ZONES`), **F6** (no committed imagery reference scenario).
All four are resolved in the post-fix status above: F1 and F7 were already
corrected in the current tree, F2/F4/F5/F6 were implemented in this pass, and
F3 was verified reachable on invariant-valid land-auction fields.


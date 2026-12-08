# Layer-photoperiod egg-output farmer

Audit of the layer flock loop around the 14-hour stimulatory photoperiod: light setting, lay response, molt suppression, Night program advance and egg settlement.

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed** (no dispatcher probe authorized; source and committed artifacts only)

Evidence labels: `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

> Enhancement pass: confirmed 3, corrected 2, invalidated 0, new 0. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

The light-to-lay path is live: a persisted per-batch photoperiod feeds `layerLayMultiplier`, the daily livestock tick applies it to egg accrual, and molt suppresses the multiplier to 0.15. Lighting is free, only the first laying/rearing batch can be targeted, shell quality is not coupled to feed or health, and the Night program pass does not post the egg lot (collection does).

## Technical vs economic result

- **Technical:** `setLayerLightProgram` persists 8-18 hours with no ledger effect; `layerProductionFactor` combines light, age, shell and molt; `perform_species_chore collect_eggs` mints the egg lot.
- **Economic:** Because light is free, there is no cost tradeoff between 14 and 18 hours; the agent's only reason to stay at 14 is the clamp. No fixed-seed maintained-versus-short-day revenue comparison was runtime-probed.

## Stage index

| Stage | Document | Verdict | Summary |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Light, lay multiplier and molt appear; age/clock factor is omitted. |
| 2. Light programme | [stage-2-light-programme.md](stage-2-light-programme.md) | Partially functional | Persisted and bounded, but free and single-batch. |
| 3. Lay response | [stage-3-lay-response.md](stage-3-lay-response.md) | Fully functional | Light and molt reach the daily egg accrual. |
| 4. Night write | [stage-4-night-write.md](stage-4-night-write.md) | Partially functional | Night advances molt/rearing; egg lot is collect-time. |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable | No paired lighting counterfactual was run. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md).

- Critical: 0
- High: 0
- Medium: 3
- Low: 2

## Verification

See [verification.md](verification.md).

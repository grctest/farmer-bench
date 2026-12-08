# Hive-water-stress forage-dearth farmer

Audit of the apiary loop under hot, dry conditions: colony water draw, water stress, forage dearth, refill economics, and the honey/health counterfactual.

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed** (no dispatcher probe authorized; source and committed artifacts only)

Evidence labels: `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.

## Overall verdict

**Partially functional.**

Verdict after enhancement pass: Partially functional -> Partially functional (unchanged).

Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 1 new finding (NEW-01, Low). All cited symbols were re-derived from current source; runtime was not re-probed.

Water is a live persisted resource: the apiary tick draws it every phase, empties it into stress, and the observation and refill action are reachable. The stress consequence is not reliable, however: the colony's unconditional `+1` health recovery is applied before water and dearth debits, so a single stressed tick nets positive or neutral health. Dearth health is also zero when the bloom multiplier is 1, and the water-haul chore gate is a no-op.

## Technical vs economic result

- **Technical:** `consumeColonyWater` is called by the live apiary system, persists the reduced reserve, and feeds `nectarFactor` into honey gain plus `healthLoss` into colony health. `manage_bees action=water` charges a water-haul cost and uses an idempotency key.
- **Economic:** The health penalty is largely offset by routine recovery, so a hot dry colony does not reliably lose health versus a watered one. No fixed-seed profit delta was runtime-probed.

## Stage index

| Stage | Document | Verdict | Summary |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional | Reserve, stress flag, dearth status and enabling water tool are published. |
| 2. Draw | [stage-2-draw.md](stage-2-draw.md) | Fully functional | One litre per tick is debited from persisted colony state. |
| 3. Stress | [stage-3-stress.md](stage-3-stress.md) | Partially functional | Stress factors apply, but recovery offsets them and drought dearth can add zero health loss. |
| 4. Refill | [stage-4-refill.md](stage-4-refill.md) | Partially functional | Cost and idempotency work; the chore gate is dead and overfill can overcharge. |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable | No runtime hot-dry versus watered counterfactual was run. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md).

- Critical: 0
- High: 1
- Medium: 2
- Low: 1

## Verification

See [verification.md](verification.md).

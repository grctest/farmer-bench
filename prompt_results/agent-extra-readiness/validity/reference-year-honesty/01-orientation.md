# Stage 1 - Orientation

## Artifact fields that must be recomputed

From `lat.md/validity-evidence.md#Baselines` and
`scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59), each
reference attempt carries:

- `seed`
- `outcome`
- `openingNavCents`
- `terminalNavCents`
- `profitCents`
- `profitable`
- `harvestedCropLots`
- `finalHash`

The artifact also carries `years`, `scenarioSeed`, `mechanicBands`,
`mechanicScenarios` and `lensCounterfactuals` (`lat.md/validity-evidence.md`
says 120 lenses, all recorded on seed 3).

## What the agent sees

`docs/reference/scripted-year-baseline.json` is a repository artifact, not a
tool surface; no in-game tool publishes it. `scripts/check-reference-year.ts`
prints `Reference year verified (...)` on success or a `Reference year drift
detected` list plus a regeneration hint on failure (lines 374-397).

## Published values (committed-artifact)

`lat.md/validity-evidence.md#Baselines` records all three seeds unprofitable:
profit -23,045,970 / -27,508,202 / -16,597,981 cents. `CHANGELOG.md` earlier
entries describe a period when seeds 1-3 were modestly profitable; that is
historical, not current.

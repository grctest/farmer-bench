# Stage 1 — Orientation: what must be recomputed

## Design intent

`lat.md/validity-evidence.md#Baselines` says `docs/reference/scripted-year-baseline.json` records the deterministic 365-day scripted result for three fixed seeds and is "reproducibility evidence, not a profitability guarantee". It names `scripts/check-reference-year.ts` as verifying "committed opening/terminal NAVs, profit cents and harvested-lot counts against a fresh dispatcher run, not just the hash and profitability boolean". `lat.md/runner-scripts.md#Scripted farm driver` adds that the driver dries and delivers grain so lots actually settle. `lat.md/scoring.md#NAV and outcomes` defines opening/terminal NAV and the dual bases.

The artifact fields that must be independently recomputed (prompt and `scripts/reference-year-common.ts:22-33`) are:

| Field | Source | Artifact path |
|---|---|---|
| `finalHash` | `runScriptedFarmYears(...).finalHash` | `attempts[].finalHash` |
| `outcome` | `result.score.outcome` | `attempts[].outcome` |
| `openingNavCents` | `result.score.opening.total` | `attempts[].openingNavCents` |
| `terminalNavCents` | `result.score.terminal.total` | `attempts[].terminalNavCents` |
| `profitCents` | `result.score.profitCents` | `attempts[].profitCents` |
| `profitable` | `result.score.profitable` | `attempts[].profitable` |
| `harvestedCropLots` | `result.harvestedCropLots` | `attempts[].harvestedCropLots` |

Committed header fields (`kind`, `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `years`, `seeds`) are context, not recomputed attempt values — but Stage 3 shows they are also not validated.

## Live evidence

`scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59) derives each field from `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })`; there is no literal copy of a committed value in the recomputation path. `--seed 1` recompute probe returned:

```
seed 1: outcome=completed openingNavCents=26586000 terminalNavCents=20951406
        profitCents=-5634594 profitable=false harvestedCropLots=1
        finalHash=c4863520024fc74001b10bc6c636d7b4465858cf53a9be41f1be26de1f659770
```

## What works

- The seven attempt fields are real outputs of the shipped driver and scoring fold, not hand-written constants.
- The committed artifact contains all seven fields for all three seeds (`1`, `2`, `3`).

## What is broken or missing

- `lat.md/validity-evidence.md#Baselines` contradicts itself in one paragraph: it first says the shipped script "is profitable on one of the three seeds", then says the regenerated reference "is therefore unprofitable on all three seeds". The committed artifact and the recompute probe both show `profitable:false` for all three.
- `lat.md/scripts-and-tooling.md#Static type and module gates` says the check "fails on hash, outcome or profitability drift", under-reporting the four numeric fields that `scripts/check-reference-year.ts:46-58` actually compares.

## How to fix

- Replace the stale "profitable on one of the three seeds" sentence with the artifact-backed "unprofitable on all three seeds", and state the exact seven compared fields in `lat.md/scripts-and-tooling.md`.
- Keep this field inventory next to `computeReferenceAttempts` so a new artifact field cannot be added without a corresponding check branch.

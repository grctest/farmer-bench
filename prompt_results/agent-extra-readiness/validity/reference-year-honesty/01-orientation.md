# 01 — Orientation: what the reference year must recompute

The reference year is one 365-day scripted farm year per committed seed. An agent auditing honesty must be able to enumerate exactly which artifact fields are recomputed, and the public tool surface must not be able to forge them.

## Documented contract

[[lat.md/validity-evidence.md#Baselines]] says `scripts/check-reference-year.ts` verifies "the committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run", and that the 1-cent `PUBLISHED_PROFITABILITY_FLOOR_CENTS` makes a `profitable` flag fail closed without requiring a profit. [[lat.md/validity.md#Publication gates]] describes V5 (`evaluateReference`) as enforcing the one-crop-year horizon. [[lat.md/scripts-and-tooling.md#Calibration and release]] says the release workflow runs `reference:check`, and [[lat.md/scripts-and-tooling.md#Reference-year partial checks]] documents `--seeds N` / `--lenses N`.

## Fields that must be recomputed

From `docs/reference/scripted-year-baseline.json` and `scripts/reference-year-common.ts#computeReferenceAttempts`:

- Per seed attempt: `finalHash`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable`, `harvestedCropLots`.
- Per mechanic scenario: `finalHash`, `outcome`, `ledgerBalanced`, `targetValueFlowCents`, `core`, `openingNavCents`, `terminalNavCents`, `profitCents`.
- Per lens counterfactual: `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, `pass`.
- Metadata: `years` (1), `seeds` (1/2/3), `scenarioSeed` (1), score bands.

Probe `probes/probe-orientation.seed1.ts` reads the committed artifact and reports:

- `kind: reference-year-baseline`, `schemaVersion: 2`, `driver: scripted_farm_year`, `days: 365`, `years: 1`, `seeds: ["1","2","3"]`.
- Three attempts with the seven fields above; all three have `harvestedCropLots: 0`.
- `ruleset: "standard"` and **no `artifactHash`** in the committed file.
- Top-level keys: `allFields`, `attempts`, `days`, `driver`, `kind`, `lensCounterfactuals`, `mechanicBands`, `mechanicScenarios`, `ruleset`, `scenarioSeed`, `schemaVersion`, `seeds`, `years`.

## Public tool surface

Probe `probes/probe-wiring.seed1.ts` enumerates `exportToolSchemas()` and finds **no publication or reference-year tool**; the only validity surface is read-only `get_validity_status` (`src/farmbench/tools/registry/observe.ts:385`), which returns gate ids, strict profile, rollout/authority/catalog counts and the CLI publication command — **no reference-year drift status**. Publication is a script (`scripts/release.ts#runReleaseWorkflow`), not a tool. This matches the prompt's premise: reference-year evidence is a release-tooling contract, not an agent action.

## Matrix

| Field / surface | Where defined | Observable to an agent? |
|---|---|---|
| Attempt fields | `scripts/reference-year-common.ts#computeReferenceAttempts` | no (script/artifact only) |
| Drift comparison | `scripts/check-reference-year.ts` | no (console + exit code) |
| V5 gate | `src/farmbench/validity/gates.ts#evaluateReference` | no (release gate) |
| Publication command | `scripts/release.ts#RELEASE_COMMANDS` | prose in `get_validity_status` |
| Reference status tool | — | **missing** |

## Finding

- **F3 (medium):** `get_validity_status` tells an agent the gate ids and publication command but never mentions the reference-year artifact, the drift check, or its current status. An agent cannot orient on the reference contract from the public surface. See [findings-and-fixes.md](findings-and-fixes.md).


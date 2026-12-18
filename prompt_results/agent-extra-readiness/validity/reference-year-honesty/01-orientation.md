# Stage 1 - Orientation

Lens: reference-year artifacts are recomputed from committed seeds and drift-checked, with no
profitability floor. This stage fixes what the docs promise must be recomputed and what the code
actually records.

## The documented contract

### Baselines (`lat.md/validity-evidence.md#Baselines`)

- `docs/reference/scripted-year-baseline.json` "records the deterministic 365-day scripted result
  for three fixed seeds; it is reproducibility evidence".
- All three seeds are unprofitable: `−23,045,970 / −27,508,202 / −16,597,981` cents profit.
- `scripts/check-reference-year.ts` "verifies the committed opening/terminal NAVs, profit cents,
  harvested-lot counts and hashes against a fresh dispatcher run".
- `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` (1 cent) "makes a published
  `profitable: true` flag fail closed if recomputed profit is below the floor, and also fails closed
  if a recomputed profit at or above the floor is published as unprofitable."
- The script "dries and delivers its grain so crop lots settle".

### Publication gates (`lat.md/validity.md#Publication gates`)

- V5 is `evaluateReference` and "enforces the one-crop-year horizon".
- "V5's check is derived from the clock contract rather than a magic literal: `REFERENCE_TICKS` is
  365 days times the number of phases, and a policy claiming a different horizon, a non-finite NAV
  or an infeasible farm fails closed."
- Missing gate sections are "rendered as a failing gate, not skipped".

### Calibration and release (`lat.md/scripts-and-tooling.md#Calibration and release`)

- `check-reference-year.ts` "recomputes the scripted 365-day reference against
  `docs/reference/scripted-year-baseline.json` and fails on hash, outcome or profitability drift";
  `bun run reference:year` regenerates it.
- Partial modes `--seeds N` / `--lenses N` bound the loops; `reference:check:quick` runs
  `--seeds 1 --lenses 1`; a partial pass is "explicitly not a substitute for `reference:check`".
- `runReleaseWorkflow` runs `RELEASE_COMMANDS`, which includes `reference-check`.

## What the artifact actually records

Source: `scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59) and
`scripts/reference-year.ts` (lines 55-69). Per attempt the artifact carries:

| Field | Meaning | Compared by the drift check? |
|---|---|---|
| `seed` | committed seed `1`/`2`/`3` | used as the lookup key, not compared |
| `outcome` | terminal farm outcome | yes |
| `openingNavCents` | opening NAV (holding basis) | yes |
| `terminalNavCents` | terminal NAV | yes |
| `profitCents` | terminal minus opening | yes |
| `profitable` | `profitCents > 0` | yes |
| `harvestedCropLots` | minted crop lots in the year | yes |
| `finalHash` | canonical terminal state hash | yes |

The artifact additionally records `kind`, `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`,
`years`, `seeds`, `scenarioSeed`, `mechanicScenarios`, `mechanicBands` and `lensCounterfactuals`
(`scripts/reference-year.ts` lines 55-69; committed values at
`docs/reference/scripted-year-baseline.json` lines 2-8).

## What works

- Every field the Baselines paragraph names (opening/terminal NAV, profit, harvested-lot count,
  finalHash, outcome) is present in the committed artifact and in the recomputation shape.
- The V5 horizon is genuinely derived from the clock contract:
  `src/farmbench/validity/gates.ts#REFERENCE_TICKS` = `DAYS_PER_CROP_YEAR * PHASES.length`
  (`gates.ts` lines 20-22), not a literal 1,460.
- The doc is explicit that the 1-cent floor does not require a profit; the committed year is a
  negative control by design.

## Gaps for an AI agent

- The documented field list is incomplete in both directions: it omits `profitable` and `seed`
  (per attempt), and it omits the mechanic-scenario and lens sections entirely in
  `validity-evidence#Baselines` (lenses are covered in `scoring#NAV and counterfactual evidence`).
- The doc presents "harvested-lot counts" as load-bearing drift evidence, but every committed
  attempt records `0` (see `02-reference-run.md`), so that comparison cannot detect anything at the
  committed horizon.
- No agent tool exposes the artifact or the check: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  has no reference-year/publish entry, so this evidence exists only for operators. That matches the
  prompt's "publication is a script, not a public tool" expectation, but it means an agent cannot
  observe or reproduce the reference-year claim from inside a session.

## Findings opened in this stage

- `RYH-05` - harvested-lot comparison is vacuous at the committed horizon (Medium).
- `RYH-12` - artifact metadata is stale/unsealed (`ruleset: "standard"`, literal `days`, no seal)
  (Low).

## Fix sketch

- Publish the attempt schema (including `profitable`) beside the artifact and regenerate the doc
  table from it.
- Either extend the reference horizon so a crop lot is actually harvested, or drop
  `harvestedCropLots` from the documented drift guarantee and state it is structurally zero.
- Replace the literal `ruleset: 'standard'` / `days: 365` with values read from the live run config
  and calendar, and stamp a canonical hash of the artifact.

# Stage 1 - Orientation

**Question:** does the agent see which sections are mandatory (V1-V9 plus V13)?

## What the docs promise

- `lat.md/validity.md` § *Publication gates*: "Ten gates (V1-V9, V13) cover fairness,
  completion, archives, scoring, feasibility, exploits, dominance, calibration, security
  and coverage; V10-V12 are conditional." `GATE_NAMES` is named as authoritative.
- `lat.md/validity-evidence.md` § *Automated evidence assembly*: assembly is complete "only
  when every section is present", and an explicit `requireAllGates: false` restores a
  legacy nine-result check.
- `lat.md/validity.md` § *Default and strict publication profiles*: the CLI passes
  `strict` unless `--profile default` is given, and strict requires all thirteen ids.

## What the code actually does

- `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS` (gates.ts:325-336) holds exactly
  V1-V9 and V13, matching the docs. It is module-private.
- `src/farmbench/validity/gates.ts#STRICT_RELEASE_GATE_IDS` (gates.ts:340-354) holds all
  thirteen ids and is exported.
- `src/farmbench/validity/gates.ts#missingMandatoryGateIds` (gates.ts:471-475) is exported
  through `src/farmbench/public/ops-validity.ts` (ops-validity.ts:85-95).
- `src/farmbench/cli.ts#runCli` help (cli.ts:46-48) documents `validity`/`publish` and
  `--profile <strict|default>` but lists no gate ids.
- `scripts/validity-gates.ts` USAGE (validity-gates.ts:54-96) describes modes and flags
  but lists no gate ids either.

## Live-caller chain for the mandatory set

`_elysia` run/release views → `src/_elysia/app/src/validity-summary.ts#buildEvidenceCompleteness`
(validity-summary.ts:468-521) → `missingMandatoryGateIds([])` (line 477) and
`missingMandatoryGateIds(presentIds)` (line 478). That is the only consumer that renders
the mandatory set, and it lives in the operator dashboard rather than the farmer's tool
surface. The CLI's only indirect exposure is the `missing` array from `--collect`
(validity-gates.ts:699), which lists failing evaluated gates - and since V6 and V13 always
fail today (findings C1, C2), the list always contains at least those two.

## What works

- The docs are explicit and correct about the default mandatory set (V1-V9 + V13) and
  about strict adding V10-V12.
- `missingMandatoryGateIds` is publicly exported, so a caller can recover the set exactly
  (`missingMandatoryGateIds([])`), and the dashboard does.

## What is broken or missing for an AI agent

- **L1 (Low):** No CLI help or command prints the mandatory/conditional/strict sets.
  `MANDATORY_GATE_IDS` is private (gates.ts:325), so an agent must infer the set from the
  docs or from a failing `missing` list. The `--collect` USAGE never mentions V13 as
  always-on, and never mentions V10-V12 as strict-only.
- **M8 (Medium):** The dashboard's orientation surface claims
  `releaseConsults: true` unconditionally (validity-summary.ts:514) while the run route
  passes no release report (routes/runs.ts:143-196), so the checklist it renders is always
  the "everything missing" projection. An operator cannot tell a real wiring check from a
  constant.

## Fixes

- Add a `--list-gates` mode (or a USAGE block) to `scripts/validity-gates.ts` printing
  mandatory, conditional and strict ids from `missingMandatoryGateIds([])` and
  `STRICT_RELEASE_GATE_IDS`.
- Attach the release report to the run view, or change
  `ValidityCompletenessView.wiring.releaseConsults` to `unknown` with a reason when no
  report is attached.

## Verdict

Partial. The authority set is correct and documented, but the agent-facing CLI does not
state it, and the one rendered surface is hardcoded.

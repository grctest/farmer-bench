# Stage 1 — Orientation

An agent reading the docs sees the publication contract described in prose but no concrete preconditions in the tool surface.

## What the docs say

- `lat.md/season-workflows.md#Reports:33` states: "Leaderboards and reports rank only rankable manifests and **carry validity evidence**." It names [[src/farmbench/season/reports.ts#buildSeasonLeaderboard]], `#buildSeasonReport`, `#collectSeasonEvidence`, `#writeSeasonReport`, `#checkSeasonAttemptArchives` and `#manifestsToResultRecords` as the machinery.
- `lat.md/scripts-and-tooling.md#Calibration and release:29` names [[scripts/release.ts#runReleaseWorkflow]] as "runs release steps" and `[[scripts/validity-gates.ts]]` as the evaluator of publication gates.
- `lat.md/validity.md#Publication gates:11` says `validityReleaseReport` "turns results into a publish/no-publish decision with evidence text".
- `lat.md/validity-evidence.md` opens with "Evidence is collected and pinned, not asserted in prose: a publish decision cites concrete artifacts."
- `README.md:3-5` frames FarmBench as not yet a proven-playable scored benchmark, which sets low expectations but does not disclose that report publication is ungated.

## What the agent actually sees (seed 1)

Probe `P1` ran `createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')`. Observation keys are:
`activity, alerts, allowExternalLabor, capacity, cashCents, cashFlow, contractor, crewHint, crewHired, date, day, deadlines, domains, fieldCount, fields, finance, herds, marketReport, noticeCount, notices, opportunities, pendingInputs, phase, readiness, reputation, rumours, tax, tick, workOrderCount, workOrderIds, workOrders, yearIndex` — day 1, morning.

There is **no validity, gate, dominance, publication, release, or evidence view** in the observation. `buildObservation` (`src/farmbench/engine/observe.ts:667`) has live callers in the observe tool registry (`src/farmbench/tools/registry/observe.ts:260`), delegation (`src/farmbench/runner/delegation.ts:126`) and play (`src/farmbench/runner/play.ts:67`), so the observation is real and wired — it simply does not project the publication seam. The agent cannot tell from its own state that publication requires V1–V9.

## Works

- Orientation data for farming is live: cash, fields, work orders, notices, opportunities, deadlines, readiness and payable/cash-flow views are present in the seed-1 observation (`P1`).
- The design docs do name the gate evaluator and the release workflow, so a human operator can find the contract.

## Broken / missing

- The documented "reports carry validity evidence" guarantee is not reflected in any tool-visible state or in the report artifact itself (see `05-report-write.md`, `P6`).
- Publication preconditions (V1–V9, dominance ≥4 seeds) are nowhere in the agent's observation, so an agent optimizing for profit has no signal that a gate exists.

## Fix

Add a read-only `get_release_readiness` tool backed by `validityEvidenceComplete` / `missingEvidenceSections` (currently unwired — see `06-gate-call-check.md`) and surface a compact `releaseReadiness` block in `buildObservation`. Update `lat.md/season-workflows.md#Reports` to describe the actual, gated behavior once implemented.

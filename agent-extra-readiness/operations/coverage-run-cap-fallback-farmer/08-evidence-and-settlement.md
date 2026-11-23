# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show the cap-driven fallback and held invariants in sealed coverage state, or is it cosmetic?

## Observed (seed 1)

Two full years were driven through the public CLI (no live provider):

| Run | Command | Result |
|---|---|---|
| No-op | `bun run farmbench run --seed 1` | `steps 1460`, `finalHash 8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2`, `navCents 19359296` |
| Scripted | `bun run farmbench run --driver scripted_farm_year --seed 1` | exit 0, `ticks 1460`, `finalHash b5ec822f7f158b1ed41bf81a88461396f5da99689bbe68bcd128d7d9ebb74245`, `navCents 21374167`, `profitCents 240167`, `profitable true`, `harvestedCropLots 1`, `soldCropLots 1`, `cropSaleRevenueCents 671688` |

Both complete the canonical 1460-tick horizon (`lat.md/core-primitives.md#Calendar`, `lat.md/simulation.md#Tick ordering`), so settlement and sealing run. The scripted year is profitable on seed 1 in the current tree — note that an adjacent audit (`agent-extra-readiness/validity/publication-gate`) recorded a `RESIDUE_REJECTED` abort for this command; that was not reproduced here (likely a transient external edit), so no mirror was used.

What the season does **not** show about this lens:

- The shipped drivers never create zoned coverage orders, so no cap fallback occurs in either year. `src/farmbench/runner/scripted.ts#runScriptedFarmYear` drives ordinary field/layer work; there is no `zones`/`cellM` coverage order in the year. The fallback evidence exists only in the direct `advanceWorkOrder` probe and the 4-phase dispatcher probe (stage 5), not in a sealed 365-day archive.
- The seed-1 dispatcher probe's over-cap `WO-001` did accumulate `doneRuns` (a percent band) and held `assertCoverageInvariants` (stages 5/7), so coverage state *is* real state — but the fallback note never entered a notice, observation, or result (`observationMentionsNote:false`), and no tool exposes `doneRuns` (`workOrderCoverageView` uncalled). The agent cannot cite the fallback from sealed evidence.
- Because the run-cap branch is unreachable (F2) and the note is unwired (F1), the published year cannot demonstrate "run-cap-driven fallback"; at best a cell-cap fallback occurred silently.

## What works

- 365-day settlement, scoring and sealing are live and deterministic (two distinct final hashes, 1460 ticks each).
- Coverage state stored on work orders is genuine, acres-exact and invariant-clean when advanced.

## What is broken / missing

- No fixed-seed year exercises or records the cap fallback; the documented behavior is cosmetic from the agent's evidence perspective.
- No coverage/fallback fields in sealed result/provenance (`lat.md/runner-internals.md#Results and provenance`, `lat.md/provenance-integrity.md#Cross-linking`).

## Fix

Add a fixed-seed persona probe/driver that creates a large `cellM:1` zoned order, drives it past the cell cap, and persists `coverage.fallback` (cause, runs, cells), the note, and an invariant-verified flag into the run archive/result; add a `reference`-style check asserting the fallback is recorded without changing standard-run hashes.

## Evidence citations

Probe captures `probe-year-noop.out`, `probe-year-scripted.out`, `probe-dispatcher.out#afterPhases`; `src/farmbench/runner/scripted.ts#runScriptedFarmYear`; `src/farmbench/engine/scheduler/work-orders.ts:860-912`; `lat.md/runner-scripts.md#Scripted farm driver:7-11`, `lat.md/simulation.md:31-35`, `lat.md/provenance-integrity.md:31-35`.

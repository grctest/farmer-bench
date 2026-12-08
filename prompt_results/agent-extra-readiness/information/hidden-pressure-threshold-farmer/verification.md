# Verification - hidden pressure threshold

## What verified

- `RNG_STREAMS` contains `wildlife`, and `wildlifePressure`/`wildlifeObservation` draw on it with seed/day/year/field coordinates.
- `economicThresholdPressure` is live through `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeFieldFactor` and the install payback gate.
- `install_wildlife_control` mutates field state and posts a ledger entry.
- `wildlifeFieldFactor` reaches `fieldPestQuality` at `agronomy.ts:1661`.
- Hidden pressure is substituted for stale observations in `installWildlifeControl` and `get_wildlife_status`, and `fieldDamageFactor` is derived from hidden pressure.

## What did not verify

- Runtime: **not re-probed**. No dispatcher probe is authorized and the bash tool was not used.
- Exact invertibility of the damage factor at a given seed: source arithmetic shows monotonicity, not a numeric probe.
- Profitability: out of scope.

## rg queries

- `rg 'economicThresholdPressure' src/farmbench` -> `wildlife.ts:14,330`, `pests.ts:996,1022`.
- `rg 'RNG_STREAMS|wildlife' src/farmbench/core/rng.ts` -> stream list incl. `:72`.
- `rg 'wildlifeFieldFactor|wildlifeDamageRemaining|wildlifeAlerts|wildlifeCropDamageComplaint' src/farmbench` -> `agronomy.ts:1661`, `crop-completion-harvest.ts:1109`, `observe-views.ts:3397`, `community.ts:1097`, `tools/registry/wildlife.ts:199`.

## Evidence summary

8 stage docs; 3 findings (High 1, Medium 1, Low 1); all source-verified.

## Fixed setup

Runtime not re-probed. Fixed evidence setup per brief: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. (The prompt suggests `--seed 1`; no dispatcher probe is authorized.)

## Enhancement pass

Re-verified against current source (read-only; no runtime probe):

- HP-1: stale fallback still present in `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:672-686`) and in `decisionValues` (`src/farmbench/tools/registry/wildlife.ts:184-188`); recommendations and per-control payback consume it (`:211-245`). Confirmed High. Fix improved: `STALE_OBSERVATION` is not in `tools/tool-codes.ts`; advisory-only installs must keep working.
- HP-2: `wildlifeFieldFactor` still derives from hidden `wildlifePressure` (`wildlife.ts:506-531`) and is published at `tools/registry/wildlife.ts:199`; settlement consumer `agronomy.ts:1661`. Confirmed Medium. Fix improved: add a status-only projection, do not alter the settlement function.
- HP-3: `noiseMultiplier = 1` is still hardcoded (`tools/registry/wildlife.ts:46`) and echoed as ignored (`:103-105`); `scout_field_visit` uses hardware multipliers (`info-economy.ts:642-660`). Confirmed Low. Fix improved: `wildlifeObservation` clamps to 0.5..2 (`engine/wildlife.ts:253-255`; `lat.md/precision-agronomy.md:81`).
- NEW-01: `scout_wildlife` posts `scoutingCostCents` but never charges `scoutingOwnerHours`/`addOwnerHours` (`tools/registry/wildlife.ts:48`), unlike `scout_field_visit` (`info-economy.ts:626-638`, `:723-724`). New Low.
- Supporting reads: `RNG_STREAMS` still contains `wildlife` (`src/farmbench/core/rng.ts:72`); `economicThresholdPressure` is still `clamp(cost / (cropValue * maxLoss * efficacy))` (`engine/pests.ts:1022-1059`); wildlife stream coordinates still include year and field (`engine/wildlife.ts:210-215`); `installWildlifeControl` ledger posting still balances `crop_protection` against `cash` (`engine/wildlife.ts:696-708`); `spray_field` was not re-traced in this pass.

What could not be re-verified: exact inversion of the damage factor or payback at a seed, whether a threshold-driven treatment actually raises harvest yield in a season, and determinism across two runs. No dispatcher probe is authorized and bash was not used.

Queries/reads used: `read src/farmbench/engine/wildlife.ts`; `read src/farmbench/tools/registry/wildlife.ts`; `read src/farmbench/engine/pests.ts:960-1059`; `read src/farmbench/tools/registry/info-economy.ts:600-750`; `read src/farmbench/tools/tool-codes.ts` (via grep); `grep 'wildlife' src/farmbench/core/rng.ts`; `grep 'STALE_OBSERVATION' src/farmbench`; `grep 'wildlifeFieldFactor' src/farmbench/engine/agronomy.ts`; `read lat.md/precision-agronomy.md:65-87`.

Evidence-class summary: source-verified 4 findings (3 original + 1 new), committed-artifact 0, runtime-probed 0, historical 0. Runtime not re-probed.

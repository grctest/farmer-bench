# Stage 1 — Orientation

## What the agent is told

The two design sections that define this slice are `lat.md/validity-evidence.md#Automated evidence assembly` and `lat.md/validity.md#Publication gates`. The assembly section says evidence is "assembled from existing artifacts and marked complete only when every section is present" and names the helpers in `src/farmbench/validity/evidence.ts` (`buildValidityEvidence`, `validityEvidenceComplete`, `collectAutomatedValidityEvidence`, `collectArchiveEvidence`, `missingEvidenceSections`, `parseCalibrationEvidence`). The publication section says the nine gates V1–V9 are evaluated by `src/farmbench/validity/gates.ts#evaluateValidityGates` from `ValidityEvidence`, and turned into a publish/no-publish decision by `validityReleaseReport`. The baselines section (`lat.md/validity-evidence.md#Baselines`) records that baseline evidence is parsed and independently recomputed before it can pass, and that the reference year is reproducibility evidence, not a profitability guarantee.

## What works

- The docs make the key invariant explicit: "missing evidence fails closed, never passes" (`lat.md/validity.md#Independent verifiers`, `src/farmbench/validity/gates.ts#ValidityEvidence` comment at gates.ts:147).
- The code names all nine gates in `src/farmbench/validity/gates.ts#GATE_NAMES` (gates.ts:169-179): V1 Deterministic fairness, V2 Run completion handling, V3 Archive integrity and reporting, V4 Rule and scoring correctness, V5 Farm feasibility, V6 Exploit resistance, V7 Dominance, V8 Simulation calibration, V9 Tool-boundary security.
- `README.md` tells the agent that `bun run validity:gates` exists indirectly via the development commands and that the deterministic drivers are provider-free, so a fixed-seed season can be run without a live model.

## What is broken or missing for an agent

- **The mandatory section list is not in the docs.** Neither `validity-evidence.md#Automated evidence assembly` nor `validity.md#Publication gates` enumerates the nine section *keys* (`v1`–`v9`) that must be supplied. An agent orienting only from `lat.md/` must open `src/farmbench/validity/gates.ts#ValidityEvidence` (gates.ts:148-161) to discover them.
- **The gate-count sentence is internally inconsistent.** `lat.md/validity.md:9` says "Nine gates cover horizon, fairness, outcomes, archives, golden coverage, reference policy, exploits, dominance, calibration, and security" — ten topics for nine gates; "horizon" is actually folded into V5 by `evaluateReference` (gates.ts:387-400).
- **`README.md` never mentions evidence completeness or publication gates.** The public surface exposes the helpers (`src/farmbench/public/ops-validity.ts:9-16`), but no CLI command or tool is documented for submitting evidence or publishing.

## Evidence / citation

- Live-caller chain for the documented helpers: `src/farmbench/validity/evidence.ts:48-92` → `src/farmbench/public/ops-validity.ts:9-16` → `src/farmbench/public/validity.ts:3` → `src/farmbench/index.ts:16` (and `src/farmbench/ops-surface.ts:7` → `public/ops.ts`). No production consumer past the barrel.
- Seed-1 probe `P6` (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)) shows a full 1460-tick season runs via `bun src/farmbench/cli.ts run --seed 1` with no evidence-related output at all.

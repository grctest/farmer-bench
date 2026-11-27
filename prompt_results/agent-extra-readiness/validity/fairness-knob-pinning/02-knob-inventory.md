# Stage 2 — Knob inventory

**Verdict: PARTIAL.** Eleven knobs are enumerated in a fixed type; there is no runtime inventory that observes which knobs actually altered the seeded run.

**Doc intent.** Prompt: "enumerate every knob that changes observations (prices, rules, catalog, calibration) from a `--seed 1` run."

**Source-verified.** `FairnessModelEvidence` (`gates.ts:44-57`): six hashes (`seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`, `settingsHash`) and five run knobs (`inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation`). `evaluateFairness` compares all eleven across models (`:283-296`). Other observation-affecting configuration exists outside this list: ruleset/cellM (`src/farmbench/engine/run-config.ts#parseRulesetId`, `#parseSpatialCellM`; `lat.md/design-decisions.md#Realism behind data presence`), calibration claims (`engine/calibration-registry.ts`), catalog hash (`lat.md/validity-evidence.md#Archive and drift comparison`). `lat.md/validity-evidence.md#Capabilities and disclosure` says `assertFairnessSettings` pins "seven hashes plus … knobs" — the type has six hashes, another doc/code drift point.

**Runtime-probed.** No seed-1 run was executed (bun absent); the inventory is source-verified, not observed.

**Agent impact.** "Every knob" is a closed-world claim; a new observing knob would not automatically appear.

**Fix.** Introduce a registry of knob ids (F-02-03) and derive both evidence and gate from it.

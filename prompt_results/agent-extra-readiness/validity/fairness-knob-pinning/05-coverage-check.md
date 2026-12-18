# Stage 5 - Coverage check

Every observation-changing knob from `02-knob-inventory.md` against what V1 (and V12) actually pin. Verdicts: **Pinned** = recomputed from a sealed artifact; **Partial** = checked for consistency but not tied to the run; **Unpinned** = attested or absent.

| Knob | V1 field | Verdict | Evidence |
| --- | --- | --- | --- |
| Seed / effective seed set | `seedSetHash` / `committedSeedSetHash` | **Partial** | `src/farmbench/validity/gates.ts#evaluateFairness` compares the operator-seed commitment (`production-verifiers.ts` line 139) but never the attempt-derived seed set (`evidence.ts#fairnessRecomputationFromAttempts`); own fixture proves mismatch passes (F-02) |
| Opening state | `startStateHash` | **Unpinned** | Only cross-model equality; omit it and `undefined === undefined` passes (F-03) |
| Prompt template | `promptHash` | **Unpinned** | Same; not linked to `AttemptManifest.promptTemplateHash` (F-03) |
| Rules / config flags | `rulesHash` | **Partial** | Must equal `--rules-hash`, but the "recomputation" is `() => rulesHash` from the same operator input (`production-verifiers.ts` line 146) (F-04) |
| Tool surface | `toolsHash` | **Unpinned** | Omittable; no tool-schema hash recorded per attempt (F-03) |
| Model settings (max tokens, temp, timeout, tool mode, span) | `settingsHash` | **Unpinned** | Omittable; no code derives it from `modelSettings` (F-03) |
| Context window / prompt budget | - | **Unpinned** | Not in `FairnessModelEvidence`; `contextTokens`/`contextSource` only on the manifest |
| Round budget | - | **Unpinned** | Not recorded anywhere |
| Inspection probability | `inspectionProbability` | **Pinned** | `production-verifiers.ts#createProductionVerifiers` -> `verifyFairness` -> `fairnessRecomputationFromAttempts`; each model's rows must agree |
| Stance | `stance` | **Pinned** | Same path; separability sub-check is optional (F-12) |
| Difficulty | `difficulty` | **Unpinned** | Cross-model equality only; `runConfigIdentity.difficulty` is sealed but unread (F-04) |
| Observability | `observability` | **Unpinned** | Cross-model equality only; `runConfigIdentity.observability` and `modelSettings.observability` are sealed but unread (F-04) |
| Perturbation | `perturbation` | **Unpinned** | Cross-model equality only; `runConfigIdentity.perturbation` is sealed but unread (F-04) |
| Catalog hash | - | **Unpinned** | Not a field of `FairnessModelEvidence` (F-08) |
| Scoring policy | `committedScoringHash` | **Pinned** | Compared with live `SCORING_POLICY_HASH` |
| Seed disclosure / prompt parity (V12) | `disclosure` section | **Unpinned in practice** | Gate recomputes when supplied, but no producer exists and the strict profile requires it (F-06) |

Tally: 3 pinned-ish (inspection, stance, scoring), 3 partial, 11 unpinned.

## Why this matters

The design claim is that V1 pins "every knob the model can see". In the implementation, the five named run knobs split into two verified (inspection, stance) and three attested (difficulty, observability, perturbation), and the six hashes that are supposed to cover start state, prompt, rules, tools and settings are mostly unverified and four of them optional. The only knob that changes the world most - the seed set - is verified twice in two incompatible ways that are never compared.

## Findings raised here

- F-02, F-03, F-04, F-06, F-08, F-12, F-15.

## Fix direction

`FairnessRecomputation.models` should carry `{provider, modelKey, seedSetHash, inspectionProbability, stance, difficulty, observability, perturbation, promptTemplateHash, modelSettingsHash, catalogHash}` derived from `AttemptManifest` fields already bound by `attemptContentHash`, and `evaluateFairness` should require each one to equal its evidence counterpart, including `recomputed.seedSetHash === evidence.committedSeedSetHash`.

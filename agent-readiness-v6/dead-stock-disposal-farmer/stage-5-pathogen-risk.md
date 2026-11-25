# Stage 5 — Pathogen risk

## Stage verdict: Partially functional

Predation death movements feed disposal clocks, method choice persists a disposal method and `predationIntroductionMultiplier` feeds disease introduction; dead-stock sale is refused by the general sale gate, but compounding outbreak risk is realism-gated.

## Scope

Trace disposal method and hygiene factors into disease introduction, plus dead-stock sale rejection and recovery.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_predation` predation `*`, `manage_livestock`/sale tools | source-verified |
| Provider schema/fallback/aliases | `method`, `herdId`/`herd_id`, product aliases | source-verified |
| Dispatcher validation | predation registration prerequisite in `setDrainage`-style availability predicate | source-verified |
| Handler | `chooseDisposalMethod` stores `disposalMethod` (predation.ts:378-404); hygiene path `checkBarnHygiene` stamps bedding/clean care tasks (406-441) | source-verified |
| Engine | `advancePredationNight` posts kill events with death movements (predation.ts:448); `predationIntroductionMultiplier` (562) called by `advanceHerdForTick` (livestock-tick.ts:694); `advanceHerdDisease` (livestock-disease.ts:133) consumes the multiplier | source-verified |
| Night caller | `advancePredationNight`, disposal compounding outbreak (realism only) | source-verified |
| Persisted state/invariants | `herd.predation`, `herd.disease`, movements under `assertPredationState` | source-verified |
| Observation | `predationAlerts`, disposal notices | source-verified |
| Ledger/NAV/scoring | disease/death reduce head and NAV; vet costs post | source-verified |

## Positive path

A prompt, hygienic disposal lowers disease-introduction multiplier and avoids the `enteric` outbreak draw; death movements make the carcass visible to the clock.

## Negative/guard path

Neglected carcasses in `realism_v1` seed `enteric` disease; dead animals cannot be sold through livestock sale gates, and compounding remains inert in standard.

## Findings

- **DS-D (Medium here):** compounding pathogen risk is realism-gated; fix at `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` as recorded at stage 4.
- **DS-B (Medium here):** inspection-related standing hits are unpublished (stage 6).

Source label: source-verified throughout. No runtime probe was run.

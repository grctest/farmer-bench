# Stage 5 — Hygiene

Barn hygiene is the persona's third husbandry handle. The tool is real and settles cash and care ledgers, and it feeds disease introduction through a live nightly path — but it is a *different* seam from lameness. A clean barn does not reduce the footbath penalty, and the hygiene state only exists after an explicit opt-in.

## What works

- `manage_predation action=hygiene` (`src/farmbench/tools/registry/predation.ts:89-99`) calls `checkBarnHygiene(state, herdId, clock, seed)`. The engine function (`src/farmbench/engine/predation.ts:321-356`) charges `BARN_HYGIENE_COST_CENTS + bedding.costCents + clean.costCents`, posts a balanced `bedding` ledger entry, records `bedding` and `clean` care tasks, sets `beddingConditionPct: 95`, draws `pestCount` from the `predation` RNG stream and stamps `lastHygieneDay`. Real state mutation and settlement. [[lat.md/livestock-systems#Predation and barn hygiene]]
- The nightly pass `advancePredationNight` decays bedding by 1.5/day to a floor of 40 and drifts pests up with a seeded 30% chance (`src/farmbench/engine/predation.ts:373-390`), so hygiene is a recurring chore, not a one-off flag. This pass runs on owner-only farms through `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:537-558`, call at `:552`, `:598`, `:943`). [[lat.md/scheduler#Standing night automations]]
- Hygiene genuinely affects disease: `predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts:476-484`) scales with `90 - beddingConditionPct` and `pestCount`, and is called from `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:496`) as `introductionMultiplier` on `advanceHerdDisease`. [[lat.md/livestock-systems#Disease and health]]
- `manage_predation action=status` returns bedding/pest counters and `predationAlerts` (`src/farmbench/tools/registry/predation.ts:100-119`), and `predationAlerts` feeds `buildObservation` (`observe.ts:960`), so the hygienic state is observable after opt-in. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **`checkBarnHygiene` requires the predation seam.** It returns `NOT_FOUND` when `herd.predation === undefined` (`predation.ts:327-328`), so the agent must first call `manage_predation action=register` (`registry/predation.ts:40-46`). A naive hygiene call on an unregistered herd silently does nothing.
- **Hygiene does not touch lameness.** The footbath gate in `programmePenalties` reads only `wetMonth` and `lastFootbathOrdinal` (`src/farmbench/engine/livestock-husbandry.ts:488-502`); there is no bedding or hygiene input. Keeping a barn spotless leaves the 0.25/day wet-month penalty untouched.
- The disease benefit is small and indirect: with `beddingConditionPct = 95` the bedding term is zero, but pest count is redrawn 0–5 (`predation.ts:345-351`) and the multiplier `(1 + pestCount*0.01 + carcass)` (`:476-484`) is only a disease-introduction modifier, not a health or lameness credit.
- The tool result returns only `{ id, costCents }` for the hygiene action (`registry/predation.ts:92-98`); neither the new bedding percentage nor the pest draw is echoed, so the agent must call `status` to verify its action landed.

## How to fix

- Return the post-action `beddingConditionPct`, `pestCount` and `lastHygieneDay` from the `hygiene` tool result (`tools/registry/predation.ts:89-99`), and surface a `hygieneDue` alert with `enablingTool: 'manage_predation'` from `predationAlerts`.
- If hygiene is meant to relieve lameness (as the prompt assumes), pass a hygiene signal into `programmePenalties` — e.g. reduce the wet-month footbath penalty when `beddingConditionPct` is high — and document it in [[lat.md/livestock-systems#Predation and barn hygiene]]. Otherwise state clearly in docs that hygiene is a disease/predation lever, not a lameness lever.
- Make `action=hygiene` auto-register the seam or return a `NOT_FOUND` with `enablingTool: 'manage_predation'` so the agent has an explicit recovery path.

## Evidence

Source-verified: `tools/registry/predation.ts:20-127`; `predation.ts:321-356,373-390,476-484`; `labor-system.ts:537-558,598,943`; `livestock-tick.ts:496`; `observe.ts:960`; `livestock-husbandry.ts:488-502`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.

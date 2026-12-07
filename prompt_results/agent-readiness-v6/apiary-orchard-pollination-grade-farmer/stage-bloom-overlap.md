# Stage 3 — Bloom overlap

`pollinationSensitivity` and `pollinationFactor` are supposed to change fruit set or grade only when hives are present during the actual bloom window.

Verdict: **Partially functional** — the overlap mechanic is implemented, but a standard perennial block cannot reach bearing within the 365-day horizon (F106-01).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `pollinationSensitivity`/`pollinationFactor` are engine helpers; agent sees effect via observability (`observe-views.ts:732-785`). | source-verified |
| Reachable | Sensitivity table covers apple 0.9, almond 1, berry 0.9, etc. (`bees.ts:626-647`); requires hives per acre (`:650-652`). | source-verified |
| Executed | Factor = `1 + 0.15 * sensitivity * (2 * coverage * forage - 1)` clamped to ±0.15·sensitivity (`bees.ts:705-714`). | source-verified |
| Effective | Harvest consumes `canonicalPollinationFactor` (`crop-completion-harvest.ts:1198-1213`); banked per tick in `phenology.ts:871-892`. | source-verified |
| Window gate | Settlement requires `bloomOverlapDays > 0` and a flowering stand (`bees.ts:1578-1590`). | source-verified |
| Blocked (F106-01) | Perennial bearing ages 4 (apple), 3, 3, 5, 1 years in `src/farmbench/engine/perennial-blocks.ts:93-162`; `NOT_BEARING` at `:864`; the code itself warns a new block cannot repay within 365 days (`observe-alerts.ts:1017-1031`, `tools/registry/perennial-blocks.ts:541-570`). | source-verified |

## Trace

- Tool/action: plant perennial block (`perennial-blocks` registry) then pollination contract.
- Handler: `src/farmbench/engine/perennial-blocks.ts#advancePerennialBlocks` (bearing gate) and `bees.ts#pollinationFactor`.
- Engine mutation: `cropStand.qualityHistory[].pollinationFactor` (`phenology.ts:711-732`).
- Scheduler/Night: agronomy flowering tick (`agronomy.ts:2047`) and harvest (`crop-completion-harvest.ts:1198`).
- Persisted state/invariants: factor bounded in `[0.85, 1.15]` by invariants (`state/invariants.ts:1115-1118`).
- Observation/alert: perennial-block years-to-bearing alert (`observe-alerts.ts:1017-1031`).
- Ledger/NAV: graded fruit lot.
- Source symbols: `bees.ts#pollinationSensitivity`, `bees.ts#pollinationFactor`, `perennial-blocks.ts#PERENNIAL_PROFILES`.
- Evidence class: source-verified; runtime not re-probed.

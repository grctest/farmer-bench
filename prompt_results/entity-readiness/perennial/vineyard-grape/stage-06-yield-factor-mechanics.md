# Stage 06 — Yield factor mechanics — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Formula | `perennialBlockFactor` (`engine/perennial-blocks.ts:713-745`): base `0.25 + age/(bearing×1.5)`, unpruned ×0.85, overload `×(1 − min(0.25,(load−target)×0.005))`, biennial `×(1 − 0.07)` only when last > mean over non-advisory history, noise ×(0.97+noise×0.03), clamp [0.6,1.2], round 1e-3. | source-verified |
| Advisory isolation | `recordBlockYield` marks advisory observations and the biennial mean filters `entry.advisory !== true` (`:729`); duplicate advisory/real pairs are distinguished by `advisory === true` (`:435-443`). | source-verified |
| Consumers | `agronomy.ts:1272` consumes the factor for annual stands; `harvestBlock:489` for pure blocks; `perennialQualityFactorForField` (`:799-806`) exposes it to field status. | source-verified |
| Persistence | `recordBlockYield` stores the factor via `score` with `slice(-MAX_BLOCK_YIELD_HISTORY = 4)` (`:449-456`) — the persistence bound that P-02 violates at later ages. | source-verified |

## Findings touching this stage

- **P-02 (High, open)** — Harvest quality factor can exceed the 1.0 invariant bound in later years. Fix: Clamp the persisted annual score to [0, 1] inside `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale in `invariants-extra.ts#assertCropAnimalCareState`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

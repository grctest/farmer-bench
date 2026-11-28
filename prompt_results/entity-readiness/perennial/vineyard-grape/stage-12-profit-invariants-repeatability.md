# Stage 12 — Profit, invariants and repeatability — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Persistence | Block age, `yieldHistory`, care-year stamps and the NAV structure all live in persisted field/state seams and cross a tick/year boundary unchanged. | source-verified |
| Invariants | `assertCropAnimalCareState` (`invariants-extra.ts:383-464`) bounds history to 4 entries and score to [0,1] — the bound P-02 can breach at later ages. | source-verified |
| Repeatability | A second season reads the same block and enforces new once-per-year guards; guard paths reject without cash or lot minting. | source-verified |
| Horizon honesty | grape cannot bear in 365 days; the repeatability proof is of state persistence, not of an in-year sale (P-07). | source-verified (arithmetic) |
| Economics | Technical support: partial (P-02/P-03/P-04 open, P-01 fixed). Economic viability: **not established** — establishment cannot repay inside one run and no fixed-seed dispatcher run was authorized. | source-verified (arithmetic) |

## Findings touching this stage

- **P-02 (High, open)** — Harvest quality factor can exceed the 1.0 invariant bound in later years. Fix: Clamp the persisted annual score to [0, 1] inside `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale in `invariants-extra.ts#assertCropAnimalCareState`.
- **P-07 (Economic / disclosure, open)** — No in-horizon monetization for `grape`. Fix: No code fix needed. Keep the disclosure in both read tools and in `lat.md/crops.md`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

# Stage 11 — Failure modes and recovery — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Non-empty field | `establishBlock` returns `FIELD_OCCUPIED` before any ledger post (`:233-242`). | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` before mutation (`:243-246`). | source-verified |
| Out-of-window / repeated work | `PRECONDITION_FAILED` for prune/thin windows and once-per-year guards (`:309-314,351-359`). | source-verified |
| NOT_BEARING / low grade | `NOT_BEARING` before lot mint; low grade reduces value via ×0.65 rather than rejecting (`:477,502-509`). | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE`; lot and cash unchanged. | source-verified |
| Stale structure | `removeBlock` filters the exact `PERENNIAL-<fieldId>` id; no other structure is touched (`:694-696`). | source-verified |
| Caller-forged score | Registry rejects out-of-range `yieldScore` (P-01 fixed); a >1 harvest factor remains the P-02 path. | source-verified |

## Findings touching this stage

- **P-02 (High, open)** — Harvest quality factor can exceed the 1.0 invariant bound in later years. Fix: Clamp the persisted annual score to [0, 1] inside `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale in `invariants-extra.ts#assertCropAnimalCareState`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

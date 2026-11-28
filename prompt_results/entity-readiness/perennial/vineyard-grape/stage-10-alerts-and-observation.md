# Stage 10 — Alerts and observation — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Alerts | `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with windows, `nextOpenDay/YearIndex`, severity (`late > 30`: prune high, thin medium) and enabling tools `prune_perennial_block` / `thin_perennial_fruit` (`engine/perennial-blocks.ts:818-880`). | source-verified |
| Observation | `buildObservation` (`observe.ts:2377`) carries `perennialBlock` (age, load, yearsToBearing, last care years, nextTool) and `perennialPayback` alerts (`:2587`); `observability.ts:1791` exposes a read-only perennial disclosure block. | source-verified |
| Status | `get_perennial_status` reports age, crop load, salvage value and `paybackBeyondHorizon` warning. | source-verified |
| Drift | Prompt says severity `late > 30 days` for both; current source uses high for prune and medium for thin — a Low doc-level drift, not a mechanic gap. | source-verified |

## Findings touching this stage

- No open finding specific to this stage.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

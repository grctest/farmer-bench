# Stage 5 — Multi-year maturation and the bearing gate — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gate | `harvestBlock` computes `age = yearIndex − establishedYearIndex + 1` and returns `NOT_BEARING` while age < 4 (`engine/perennial-blocks.ts:476-477`). | source-verified |
| Arithmetic | With bearing 4, a block established in year 0 reaches bearing in year 4−1; a single 365-day run therefore cannot sell apple. | source-verified (arithmetic) |
| Disclosure | `get_perennial_profiles` sets `noMonetizationPath: true`, `yearsToBearing: 4`; `get_perennial_status` sets `paybackBeyondHorizon` and a warning. | source-verified |
| Honesty | The agent is told this is a capital/NAV play; no fake in-year harvest is possible through the public handler (P-07). | source-verified |

## Findings touching this stage

- **P-07 (Economic / disclosure, open)** — No in-horizon monetization for `apple`. Fix: No code fix needed. Keep the disclosure in both read tools and in `lat.md/crops.md`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`apple`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

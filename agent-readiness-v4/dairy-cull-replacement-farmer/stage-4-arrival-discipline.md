# Stage 4 — Arrival discipline (v4)

**Intended behavior (lat.md).** A six-day arrival standstill blocks quick resale on every exit, and its clock is visible (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Works now.** `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts:856-897`) is enforced on `manage_livestock sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1250`) and on both depth outlets (`src/farmbench/tools/livestock/registry-livestock-depth.ts:223-237,451-465`); the seed-1 probe confirmed `auction` → `STANDSTILL_BLOCK {daysRemaining:6}` for a fresh feedlot herd.

**Broken / missing.** `cull_livestock` still checks only `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-636`; probe: fresh-herd cull OK), and `send_to_processing` has no arrival check (`src/farmbench/tools/registry/markets.ts:1380-1454`; probe: fresh-herd processing OK). The clock is not published: `foundation.ts:257` reports only the reportable-disease standstill, and no observation alert names the arrival block (DCR-03/04).

**Exact fixes.** Add the authoritative `arrivalStandstill`/quarantine/sale gate to all five sale paths; publish `arrivalStandstill(...)` in herd status, movements and observation with the clear day.

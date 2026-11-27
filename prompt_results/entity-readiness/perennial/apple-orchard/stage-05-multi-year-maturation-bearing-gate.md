# Stage 5 — Multi-year maturation and the 365-day bearing gate (`apple`)

**Stage verdict: Partially functional.** The gate is honest and source-derived; no committed multi-year scripted path reaches bearing.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `harvestBlock` returns `NOT_BEARING` while `age < bearingAgeYears` | S | `src/farmbench/engine/perennial-blocks.ts:449–450` (`age = clock.yearIndex − establishedYearIndex + 1`) | pass |
| Apple bearing age = 4 in profile and disclosure | S | `src/farmbench/engine/perennial-blocks.ts:34`; `registry/perennial-blocks.ts:265`, `:284` | pass |
| 365-day horizon makes an apple sale impossible in one run | S (arithmetic) | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR = 365`; at `clock.yearIndex = establishedYearIndex`, `age = 1 < 4` | pass — impossibility proven, not runtime-probed |
| Pre-commitment disclosure flags `noMonetizationPath` | S | `src/farmbench/tools/registry/perennial-blocks.ts:283`; `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts:824–851` | pass |
| `get_perennial_status` reports `yearsToBearing` and warning | S | `src/farmbench/tools/registry/perennial-blocks.ts:322–363` | pass |
| A shipped multi-year driver exercises a second year of block state | S | grep of `perennial` in `src/farmbench/runner/**` finds only NAV result fields; `runScriptedFarmYears` has no perennial calls | **gap** |

## Full trace

- **Tool/action** — `harvest_perennial_block` (order 150.5, `field_work`, `M/A/E`) and read-only `get_perennial_profiles` / `get_perennial_status` (`phase '*'`).
- **Registration/availability** — all three single entries; no prerequisite; the read tools are available on day 1 so an agent can learn the four-year gate before paying establishment cost.
- **Handler** — `registry/perennial-blocks.ts:166–178` forwards `context.seed` to `harvestBlock`; a `NOT_BEARING` rejection returns the original state with `{fieldId}`.
- **Engine mutation** — none while juvenile; the only state changes are the establishment/care mutations of stages 2–4. `clock.yearIndex` advances only after day 365.
- **Scheduler/Night** — no Night pass advances a block's age; age is derived from the clock at read time, so a multi-year horizon (>365 days) is required for apple bearing. No shipped scripted driver establishes a block.
- **Observation** — `perennialPaybackAlerts` emits a medium-severity alert while `yearsToBearing > 0`; `get_perennial_status` carries the same warning plus `paybackBeyondHorizon`.
- **Ledger/NAV** — the block stays as a NAV-bearing structure throughout the juvenile years; no fruit cash posts.
- **Invariants** — `establishedYearIndex` and `establishedDay` are not separately bounded in `invariants-extra.ts:382–399`, but `establishedDay` is checked 1–365.

Honesty verdict: a four-year bearing horizon is reported as a capital/NAV play, not a fake in-year harvest. The impossibility is **source-derived**, not runtime-probed.

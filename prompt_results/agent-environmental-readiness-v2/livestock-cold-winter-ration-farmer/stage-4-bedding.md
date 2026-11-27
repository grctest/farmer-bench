# Stage 4 — Bedding

**Question:** is `WINTER_BEDDING_MULTIPLIER` real, and does bedding consumption/allocation mutate state?

## Source-verified mechanics

- `WINTER_BEDDING_MULTIPLIER = 1.5` (`src/farmbench/engine/grazing.ts:106`).
- `winterRationForHousing` computes `beddingKgPerHeadDay = dailyBeddingKg(1) * (winterActive ? 1.5 : 1)` (`grazing.ts:491-492`).
- The Night tick pre-computes herd bedding demand from that ration divided by four ticks/day: `total + Math.ceil((head * ration.beddingKgPerHeadDay) / 4)` (`src/farmbench/engine/livestock.ts:396-402`) and routes it through the bedding-shortfall check.
- `livestock-husbandry.ts#winterBeddingShortfall` (`:738-...`) charges health/output penalties when bedding age exceeds `BEDDING_DRY_DAYS = 7` (`:661`) in cold weather; `herdDiscipline` applies `WINTER_BEDDING_SHORTFALL_HEALTH` and `_OUTPUT` (`:554-564`).
- Bedding stamps are written by husbandry actions (`care.lastBeddingDay`) and surfaced in `get_herd_status` / `get_observation`.

## Gaps / broken

- `get_herd_status` treats bedding as dry for only **2 days** (`foundation.ts:444-447,455-460`) versus the engine's 7-day standard — the agent may over-buy or under-buy bedding relative to the settlement rule.
- `get_winter_ration` exposes `beddingKgPerHeadDay` but not the current bedding age or dry-day window, so the agent must combine three tools to price a bedding decision.

**Verdict:** works — multiplier drives real demand and shortage penalties; read-window mismatch is the defect. **Runtime-probed: none.**

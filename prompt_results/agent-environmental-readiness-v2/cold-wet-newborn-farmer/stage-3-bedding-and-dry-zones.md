# Stage 3 — Bedding and dry zones

**Question:** does `herdDiscipline` enforce the bedding protections the assessments imply, and do they mutate risk state?

## Source-verified mechanics

- `herdDiscipline` computes `beddingDry` from `herd.care.lastBeddingYearIndex/lastBeddingDay` with `BEDDING_DRY_DAYS = 7` (`src/farmbench/engine/livestock-husbandry.ts:521-531,661`), feeds it to `assessColdWetNewborn`, and applies `healthPenalty`, `gainMultiplier`, `yieldMultiplier` and `headLost` when the code is `COLD_WET_RISK` (`:539-551`).
- A separate `winterBeddingShortfall` check charges `WINTER_BEDDING_SHORTFALL_HEALTH` and `_OUTPUT` using bedding age (`:554-564`).
- `perform_animal_care action=bedding` (`src/farmbench/tools/registry/animal-care.ts:308`) stamps `care.lastBeddingDay` and charges a published cost — a real mutation of the risk input.
- `get_winter_ration` publishes `beddingKgPerHeadDay` with `WINTER_BEDDING_MULTIPLIER = 1.5` (`grazing.ts:106,491-492`), so the agent can price the requirement.

## Gaps / broken

- `get_herd_status`'s 2-day dry window (`foundation.ts:444-447`) contradicts the engine's 7-day window; an agent can see `beddingDry: true` for a 3–7 day old bed while `herdDiscipline` already applies the cold-wet penalty.
- Bedding is a boolean stamp, not a moisture quantity; repeated rain within the 7-day window does not reduce `beddingDry`, even though `assessColdWetNewborn` separately uses `precipMm` as an independent factor.

**Verdict:** partially enforced — engine truth is real, tool read is wrong. **Runtime-probed: none.**

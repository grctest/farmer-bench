# Stage 2 — Cold uplift

**Question:** do `RUMINANT_COLD_UPLIFT` / `MONOGASTRIC_COLD_UPLIFT` raise per-species demand under freezing weather?

## Source-verified mechanics

- Constants: `RUMINANT_COLD_UPLIFT = 0.12`, `MONOGASTRIC_COLD_UPLIFT = 0.2` (`src/farmbench/engine/grazing.ts:94-96`), described as plan-05 midpoints (+8–15% / +15–25%).
- `winterRationForHousing` applies `uplift = tMinC < 0 ? (ruminant ? 0.12 : 0.2) : 0` to hay and silage kilograms per head per day (`grazing.ts:472-490`). Ruminants are beef_cow_calf, dairy_cow, sheep, feedlot.
- The tick calls `winterRationForHousing` with regime-aware tMin (`src/farmbench/engine/livestock-tick.ts:993-998`) and uses its stored-feed total as `feedNeedPerHead` (`:999-1003`).
- Fallback path: when a winter species has no stored hay/silage amount and `tMinC < 0`, the tick multiplies the baseline ration by `(1 + uplift)` (`livestock-tick.ts:1036-1046`).

## Gaps / broken

- Both paths are inside `if (winterActive && headAfterFox > 0)` (`livestock-tick.ts:992`). A hard freeze during the pasture growing season (e.g. days 1–60 or 300–330 depending on `isPastureGrowingSeason`) produces **no cold uplift at all** — the comment at `:978-982` claims "other species keep the baseline ration with a cold uplift below 0 C," but that branch is unreachable outside winter.
- The uplift is a flat step at 0 °C; there is no severity scaling for −20 °C versus −1 °C beyond the separate wind-chill penalty.

**Verdict:** works within winter; freezing shoulder-season days are not uplifted. **Runtime-probed: none.**

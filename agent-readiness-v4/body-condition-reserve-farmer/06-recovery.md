# 06 — Recovery (v4, seed 1)

**Works.** Feed and water top-ups still settle into `feedReserveKg`/`waterReserveL`; `manage_forage action=budget` records head-day intent and `forageAlerts` (`src/farmbench/engine/forage.ts:669`) reaches `allAlerts` (`src/farmbench/engine/observe-views.ts:1776`). Condition can rebuild through the tick's condition-drift term. `order_input` expresses product/quantity/timing/budget for reserve purchases.

**Still-open (F-05, partial progress).** There is still no reserve/freeze/condition alert in `allAlerts` — the list (`:1757-1784`) includes `forageAlerts` but no `reserveAlerts`. One partial improvement: `src/farmbench/engine/care.ts:245-248` now pushes `feed_reserve_empty` / `water_reserve_empty` into care reasons, but that path still depends on care state existing and does not cover a falling BCS or a frozen-water warning computed from weather.

**Still-open (F-06).** `src/farmbench/tools/livestock/registry-livestock.ts:469` (feed) and `:1156` (water) add to reserves with no `head <= 0` guard; no `DEAD_HERD` code or `head===0 ⇒ valueCents===0` invariant was found. Zero-head herds still accept top-ups and retain book value.

**Agent impact.** Recovery is playable but the wake-up call is weak, and a collapsed herd remains a book-value zombie. Source-verified, runtime not re-probed.

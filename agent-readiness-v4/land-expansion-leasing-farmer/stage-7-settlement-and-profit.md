# Stage 7 — Settlement and profit (v4)

**Works.** Rent installments, term-loan covenants/defaults, property tax and notices settle through the Night system; the scripted driver dries and hauls grain before `sell_spot` (v2 fix). **Improved since v3:** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. LE-16's profit half stays PARTIAL: seed 1 is unprofitable and there is no expansion-specific band.

**Still-open.** `getNavBreakdown` cannot reconcile all `scoreFarmRun` buckets (LE-06), contractor bookings post no cost (LE-11), and no dedicated `expansion_farmer` driver publishes an acquired-acres payback (LE-16 residual — a product decision). No fresh expansion-driver probe was run.

**Fix.** Add missing NAV buckets, settle contractor bookings, and (product decision) add an expansion driver plus a per-scenario profitability band.

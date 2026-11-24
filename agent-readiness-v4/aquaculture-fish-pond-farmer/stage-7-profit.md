# Stage 7 — Profit (v4)

**Works.** A full build → stock → care → harvest → sell cycle is mechanically reachable and settles cash; pond capital is NAV-neutral (F3), unique lot ids (F6), and grade reaches cash (N6). The whole-farm `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit.

**Still-open.** Negative unit economics — 300¢ input vs 270¢ revenue per fingerling (`src/farmbench/engine/animal-enterprises.ts:27-31`, F1) — mean every extra fingerling reduces NAV; prices are not catalog data (F7); there is no pond-only reference or `check-fish-year` gate (F8); and the `aquaculture_year` driver polls a surface with no pond data (N9). These require external fish price/cost data and a product decision (standalone vs bounded side-enterprise), not arbitrary constants. No fresh full-season pond probe was run.

**Fix.** Reprice/register fish, add a `scripted_fish_year` driver and profitability gate, then confirm a one-cycle positive score with a fixed-seed probe.

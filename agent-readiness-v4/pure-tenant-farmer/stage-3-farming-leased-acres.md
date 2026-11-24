# Stage 3 — Farming leased acres

**Current state: works.**

Leased parcels become fields usable by `plant_field`/work orders; owner-operated work orders auto-bind and activate on leased fields (F11 FIXED). Water rights write both `lastIrrigationYearIndex` and `lastIrrigationDay`, so irrigation keeps the water-date invariant clean (N2 FIXED; `src/farmbench/engine/water-rights.ts`). Tile drainage on leased ground still leaks value in NAV and field observations expose no `tenure` (out of scope — no permanent improvements). Source-verified, runtime not re-probed.

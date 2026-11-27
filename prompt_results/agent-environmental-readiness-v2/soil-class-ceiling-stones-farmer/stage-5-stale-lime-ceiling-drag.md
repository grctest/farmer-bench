# Stage 5 — Stale lime ceiling drag

**Verdict: DEFINED BUT NOT REACHABLE IN A 365-DAY SEASON BY DEFAULT.**

- `src/farmbench/engine/soil-grading.ts#limeStaleStatus` (`:347-409`) returns `stale/ceilingDragRetained` only after a window and without a re-test; `#limeStalenessYieldFactor` (`:412-414`) then applies a 0.97 yield drag.
- The default window is `LIME_STALE_DAYS_WITHIN_HORIZON = 1.5 × 365 = 547.5 days` (`:305-314`), **longer than the 365-day benchmark**. The literal three-season rule (`LIME_STALE_SEASONS = 3`, `:301`; `LIME_STALE_DAYS = 1095`, `:303`) cannot mature in one season and is flagged `PAYBACK_BEYOND_HORIZON` (`:362-368`).
- The only production caller, `src/farmbench/engine/crop-completion.ts:1756-1772`, passes status/dates but **no `staleAfterDays`**, so the 547.5-day default applies. A freshly limed field in a one-year run is always `lime_within_validity_window`; stale-lime drag is effectively unreachable.
- `apply_lime` is a real tool (`src/farmbench/tools/registry/field-work.ts:330`) and `soil.ts#applyLime:672-689` mutates pH, but the "old lime stops lifting pH" edge cannot be observed or priced in the audited horizon.
- **Fix:** set the audited default to a within-season window (e.g. 0.5-0.75 seasons) or make the harvest caller pass an explicit `staleAfterDays`, and expose `limeStaleStatus().reason` in `get_field_status`.

Design intent: `lat.md/precision-agronomy.md#Variable rate` (lime prescriptions); `lat.md/crops.md#Soil`.

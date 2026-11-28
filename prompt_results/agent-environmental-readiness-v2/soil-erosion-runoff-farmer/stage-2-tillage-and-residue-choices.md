# Stage 2 — Tillage and residue choices

Tillage policy and residue cover set the erosion baseline for the season.

**Design intent:** `lat.md/crops.md#Tillage strategy and field plans` states whole-field tillage strategy is additive and never decides work for the agent; `lat.md/tool-catalog.md#Field and animals` lists work orders.

**What works (source-verified):** `TILLAGE_POLICIES` (`tillage-policy.ts:23`) defines the systems and `tillagePolicyFor` (`:70`) resolves field policy; `tillagePolicySettlement` feeds `settledTillage.residueKgHa` into cover (`agronomy-field-weather.ts:249-251`) and into `erosionLossKgHaPerYear` through `erosionMultiplier` (`agronomy.ts:1006-1012`). Work orders reach the systems through the standard registry path.

**No new finding:** the choice is reachable and mutation-backed. The only weakness is that the agent-facing erosion number used to price the choice comes from the proxy tool of Stage 1 (F-1 in `findings-and-fixes.md`).

**Verdict:** tillage/residue levers are live and reachable.

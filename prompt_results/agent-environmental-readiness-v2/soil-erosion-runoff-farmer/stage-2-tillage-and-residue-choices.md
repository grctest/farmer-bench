# Stage 2 — Tillage and residue choices

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:23-60`) publishes fuel, erosion, residue-retention and compaction multipliers for conventional/reduced/strip_till/no_till/ridge; no-till has the lowest erosion multiplier (0.25) and highest residue retention (0.9).
- Reachability: `set_tillage_system` is a registered public tool (`src/farmbench/tools/registry/field-work.ts:1177`); the generated schema fallback table contains the tool key (`tools/input-schema-fallbacks.json`). `tillagePolicyFor` (`:68-72`) reads `field.tillageSystem` and defaults to conventional, so a standard run without a system is byte-identical.
- Real effects: `agronomy.ts:1006-1012` multiplies computed erosion by `tillagePolicyFor(field).erosionMultiplier`; `tillagePolicySettlement` (`:144-168`) decays residue and eases compaction each tick; `TILLAGE_FORBIDDEN_OPERATIONS` (`:75-83`) makes no-till refuse `till`/`plow` via `assertTillageSystem` (`:106-114`).
- Residue also feeds cover: `src/farmbench/engine/agronomy-field-weather.ts:249-251` sets `coverPct = 0.1 (bare) or 0.6 (crop) + min(0.2, residue/20000)`, which lowers runoff transport and erosion protection.

Design intent: `lat.md/crops.md#Tillage strategy and field plans` — "additive to existing per-pass physics and never decide field work for the agent."

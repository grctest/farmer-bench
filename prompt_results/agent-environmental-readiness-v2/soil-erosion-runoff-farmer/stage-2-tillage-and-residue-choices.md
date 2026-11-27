# Stage 2 — Tillage and residue choices

**Design intent.** `lat.md/crops.md#Tillage strategy and field plans` says whole-field tillage strategy and residue set the erosion baseline and are agent-authored; the prompt asks whether the options are reachable through work orders.

**Exposed / reachable / functional**

- `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1127`) is phase-gated M/A/E and writes `field.tillageSystem` as a real state mutation; generated schema exposes `tillageSystem`/`system` and `fieldId`.
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` (`:23`) publishes per-system `erosionMultiplier`, residue and compaction bands; `tillagePolicyFor` (`:64-71`) defaults to conventional.
- The live tick applies the multiplier: `erosionRateKgHa = erosionLossKgHaPerYear(...) * tillagePolicyFor(field).erosionMultiplier` (`src/farmbench/engine/agronomy.ts:762-769`), and `tillagePolicySettlement` supplies residue used in `coverPct` (`agronomy-field-weather.ts:78`, `:200-202`). A `till` order on a no-till field is refused (`lat.md/crops.md:47`).

**Broken / missing for an AI agent**

- The tool is a **record-only** action: it is not a work order and consumes no machine/operator time, so an agent cannot budget the transition or compare cost through `create_work_order` (the design explicitly says tillage strategy is additive and never decides work for the agent — but the agent has no priced lever for residue retention beyond `till` passes).
- `get_field_status` shows `tillageSystem` but not the policy's `erosionMultiplier`; the agent cannot quantify the choice without reading source.

**Fix.** Publish `erosionMultiplier`/residue/compaction bands in `set_tillage_system`'s result and `get_field_status`, and add a priced transition work-order option if the lever should carry capacity cost.

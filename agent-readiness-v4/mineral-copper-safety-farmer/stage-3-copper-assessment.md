# Stage 3 — Copper assessment (v4)

**Intended behavior (lat.md).** The agent should score copper-toxicity risk *before* committing a supplement (`lat.md/livestock-systems.md#Nutrition and growth`).

**Works now.** `assessCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:420-491`) genuinely models species/product/dose risk, and committing a toxic dose posts real deaths, a health crash, a vet bill and a 28-day/112-tick withdrawal (`registry-livestock-followups.ts:537-626`). A seed-1 probe confirmed the exported schema exposes `moldRisk` but not a copper-risk argument.

**Broken / missing (MC-03).** The assessment is still commit-then-report: the pure function is called only inside `mineralsFollowup` after the lot is consumed (`registry-livestock-followups.ts:554`). No `assess_copper_risk` tool exists, `buildObservation` carries no copper field, and the invalid-lot payload lists both SKUs as accepted so the agent cannot infer that `mineral-mix` is poisonous to sheep without prior knowledge.

**Exact fixes.** Add a read-only `assess_copper_risk` tool, an `acceptCopperRisk` acknowledgement for sheep + `mineral-mix`, and a species-aware `accepted` list.

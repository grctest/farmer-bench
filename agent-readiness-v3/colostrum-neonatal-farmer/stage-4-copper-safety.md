# Stage 4 — Copper safety

## Intended behavior

`lat.md/livestock-systems#Nutrition and growth` states that `assessCopperPoisoning` with `COPPER_TOXICITY_WITHDRAWAL_DAYS` gates copper dosing; `lat.md/compliance-trade#Food safety` says withdrawal periods and residue tests gate animal sales. The intended loop: assess toxicity risk before dosing, respect a withdrawal window after any risky dose, and have that window really block a sale of a young treated animal.

## What works now

- Exposed, reachable, and genuinely committable. `manage_livestock action=supplement_minerals` with a `mineral-mix` lot on a sheep herd runs `assessCopperPoisoning` → `applyCopperPoisoning` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:541-626`, `src/farmbench/engine/livestock-nutrition.ts:420-491,536-642`). This is the FIXED form of the old flat refusal (FX-03): the dose is booked, inventory is consumed, deficiencies are cleared, and the consequences post.
- Probe result (seed 1, 20 sheep, 20 kg mineral-mix): `outcome: COPPER_TOXICITY`, `severity: 1.0`, `doseMgPerHead: 160`, 3 head dead, health 82 → 54.5, vet bill 16,250 cents debited to `veterinary` and credited from cash, and a treatment `TRT-H-002-4` with `withdrawalTicks: 112` (= 28 days × 4, `COPPER_TOXICITY_WITHDRAWAL_DAYS` at `src/farmbench/engine/livestock-nutrition.ts:68`).
- The species/product gate is correct: the same 20 kg of copper-free `sheep-mineral` on 20 sheep returned a clean supplement result with no toxicity fields (`src/farmbench/engine/livestock-nutrition.ts:439` — only `sheep × mineral-mix` poisons).
- Withdrawal gating is live. `recordTreatment`/`withdrawalTicksRemaining`/`checkLivestockSaleAllowed` (`src/farmbench/engine/livestock-health.ts:32-70,88-132`) are consumed by the herd-sale/collect paths (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:237,429`) and by the residue-test selection in `sell_product` via `matchingWithdrawalActive` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:272,388-395`). `applyCopperPoisoning` stamps the group treatment in the herd-detail path, so the gate sees it (`:561-579`).
- A dry-run preview path exists for livestock (`src/farmbench/tools/registry.ts:191-202` includes `livestock` in `DRY_RUN_DOMAINS`), so a careful agent can preview a dose before committing.

## What is broken or missing now

- **Commit-then-report design (CN-09, Medium).** There is no dedicated non-mutating `assess_copper_risk` tool. `assessCopperPoisoning` is pure and exported, but the only exposed path calls it inside the committing handler; the warning arrives after inventory, health, head count, and the vet bill have already moved. The agent must know from documentation (or discover via `dry_run`) that cattle mineral is toxic to sheep. Observation gives no copper warning.
- **Binary toxicity, provisional constants (CN-09, Medium).** Any positive quantity of `mineral-mix` to sheep sets `poisoned: true`; severity only scales the damage (`:442-454`). There is no sub-toxic low-dose band, and the whole curve is explicitly marked PROVISIONAL / low confidence (`:43-51`). "Balancing minerals safely" is therefore an avoid-the-SKU rule, not a dosing discipline.
- **Withdrawal is undisclosed in observation (CN-10, Medium).** `supplement_minerals` returns `withdrawalTicks`/`withdrawalTicksRemaining` in its data, and `get_herd_status` can show treatments, but `buildObservation` never surfaces an active-withdrawal herd with the remaining ticks or the blocked products. This is the residual of v2 small-ruminant N1: the gate is correct, but an agent cannot plan around it from the prompt.
- **Per-head cap fallback (Low).** Above `COPPER_DOSING_PER_HEAD_CAP = 100` animals, only the first 100 individuals are stamped and the rest keep herd-level decay (`src/farmbench/engine/livestock-nutrition.ts:73-79,581-641`), producing a mixed sale state with no explicit agent warning beyond `capped: true`.

## Exact fixes

1. Expose `assess_copper_risk` as a read-only tool that calls `assessCopperPoisoning` with the herd species, candidate product, quantity, and head and returns the outcome, deaths, vet cost, and withdrawal — without mutating state. Document `dry_run` for `manage_livestock` in the tool description.
2. Replace the binary `poisoned` rule with a provisional low-dose band and calibrate `COPPER_MG_PER_KG_CATTLE_MINERAL`, `COPPER_TOXIC_MG_PER_HEAD`, and `COPPER_TOXICITY_WITHDRAWAL_DAYS` against a veterinary source register (or label them explicitly as game-balance constants rather than pseudo-clinical facts).
3. Add a withdrawal alert to `src/farmbench/engine/observe.ts#buildObservation` listing each herd with `withdrawalTicksRemaining > 0` and the products it blocks, with the enabling tools (`collect`/`process_livestock`).
4. Report `capped: true` as a high-severity notice when a dose exceeds `COPPER_DOSING_PER_HEAD_CAP`, so a large flock is not assumed fully covered.

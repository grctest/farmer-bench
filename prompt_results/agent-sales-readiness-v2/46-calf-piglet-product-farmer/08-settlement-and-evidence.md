# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the docs say

- [[scoring#NAV and outcomes]]: NAV is the single source of truth, with holding and forced bases; livestock is a NAV bucket and a forced-liquidation haircut.
- [[validity#Exploits, metamorphic, and counterfactual]] and [[validity-evidence#Counterfactual lens harness]]: a persona lens must price a real seam on a fixed seed; a proxy lens is labelled.
- [[season-workflows#Attempt execution module]]: scored attempts run through the same dispatcher.
- [[testing#Golden runs]]: the golden canary is 24 ticks; the economic anchor is the scripted-year reference.

## What the code does - static 365-day walkthrough

No runtime probe was executed (operator compute policy; no test suite or full season was run). The following sequence is read from the code:

**Piglet (swine), reachable end-to-end:**
1. Day 1: `buy_livestock {species: 'swine', head: n}`. Purchase age 180 days (`animals.json:112`), `daysSinceBirth = 180`, `sowHead = min(8, n)`, cash debited 30,000 c/head + starter feed (`registry-livestock-sales.ts:1930-2250`).
2. Six-day arrival standstill, then `manage_livestock {action: 'wean', herdId, headCount}` passes the herd-level gate (`weanFollowup`, followups `:1535`) and writes `weanedHead`, with a 140 c/head premium (7 kg x 20).
3. `process_livestock {herdId, headCount, product: 'piglet'}` passes the gate and mints a `piglet` lot at 5,000 c/head (`animal-care.ts:1218-1508`).
4. `sell_product {product: 'piglet', quantity}` prices the lot grade through `settledLotPriceCents`, posts cash, and moves processor standing (`registry-livestock-sales.ts:476-1630`).
5. Result: cash increases by the settled piglet value; NAV loses the premium it had counted; standing increases.

**Beef calf, only partially faithful:**
1. `buy_livestock {species: 'beef_cow_calf', head: 6-40}`: no `daysSinceBirth` is written (`registry-livestock-sales.ts:1949-1983`, `:2236`).
2. `manage_livestock {action: 'wean'}`: fails `WEAN_NOT_READY` ("below weaning age") because age reads 0 (`weanFollowup:1532`), no matter how many days pass (`livestock-tick.ts:1035-1039` only increments an existing value). Exception: a manual `assist_birth` resets the dam's stamp to 0, but that still requires 180 more days.
3. `process_livestock {product: 'beef-calf'}`: can succeed once the weight-derived age fallback reaches 180 days (about 387 kg on the beef curve, `animal-care.ts:1232-1242`), minting a 150,000 c/head lot with **no** weaned premium.
4. `sell_product {product: 'beef-calf'}` settles cash at the graded price.
5. Result: cash lands and NAV moves, but the documented weaning/premium mechanic is unreachable for cattle in a real run; the "calf" is an arbitrarily weighted animal.

**NAV:** `weanedHeadPremium` is a signed NAV bucket in both bases (`src/farmbench/engine/scoring.ts:801`, `:845`, `:897`, `:956`), so the premium does affect the score while it exists. It is removed when the lot sells (`livestock-value.ts:294-317`).

## Evidence coverage

- The committed scripted-year reference is layer/crop based: the driver rotates fields and runs a layer flock (`src/farmbench/runner/scripted.ts:252-292`, `:445-450`), so no calf or piglet sale appears in `docs/reference/scripted-year-baseline.json`.
- The 24-tick golden canary is an empty run (`lat.md/testing.md`), not a young-stock scenario.
- The v6 persona lane for this prompt is `herdLens('46-calf-piglet-product-farmer', 'youngstock value', HEALTHY, WEAK, ['raised','unweaned'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1423`): it patches herd value/health on a synthetic opening and reads NAV, so it never exercises wean, process or `sell_product`.
- The e2e/UX spec for this prompt (`ux_playwright/specs/sales-prompts/46-calf-piglet-product-farmer.e2e.ts`) is a dashboard spec that marks the young-stock sale UI as failing, not an engine settlement test.

## Assessment

**Works:** the settlement mechanics are real, not cosmetic - cash, receivables, NAV and processor standing all move on the code paths traced above.

**Broken or missing for an AI agent:**
- There is no committed fixed-seed artifact that runs the young-stock product chain end-to-end, so a regression in `sellLivestockProduct` for piglet/beef-calf would not be caught by the reference year or the persona lens. The only beef wean coverage injects a `daysSinceBirth` the normal purchase path never produces.
- The 365-day outcome for cattle cannot show the documented premium because the wean path is dead there.

**Fix:** add a scripted young-stock driver (buy swine, wean, process, sell; buy beef, calve, wean, process, sell) and pin its cash/NAV/hash in the reference artifact; make the persona lens drive the real tool chain instead of a herd-value proxy.

**Evidence:** source-verified and committed-artifact; runtime-probed: none.

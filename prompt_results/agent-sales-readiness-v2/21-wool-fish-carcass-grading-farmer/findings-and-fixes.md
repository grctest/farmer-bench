# Findings and fixes — 21-wool-fish-carcass-grading-farmer

Severity-ranked findings for the lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**PARTIAL** — Wool, carcass and fish grade-to-cash chains are live, but dressing yield is a hardcoded literal, fish has no catalog SKU or published grade in observation, the animal-product quote in `saleableLots` is zero, and the published lens counterfactual is a synthetic wool lot.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | High | OPEN | Dressing yield is a fixed literal with no state or tool path | 2,7,8 | source-verified |
| F-02 | Medium | OPEN (price sub-issue fixed) | Fish has no catalog SKU; projected grade and health thresholds unpublished | 1,2,4 | source-verified |
| F-03 | Medium | OPEN | Animal-product quote in `saleableLots` is zero | 1 | source-verified |
| F-04 | Medium | OPEN | Published lens counterfactual is a synthetic wool lot, not a grading season | 8 | committed-artifact + source-verified |
| F-05 | Low | OPEN | `WOOL_CENTS_PER_LB` duplicates the catalog price | 3 | source-verified |
| F-06 | Info (works) | WORKS | Live wool/carcass/fish grade and settlement chain | 3,4,5,6 | source-verified |

---

### F-01 — High — Dressing yield is a fixed literal with no state or tool path

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 2,7,8
- **Observation:** `tools/registry/markets.ts:1245,1251,1255` hardcodes 0.62/0.74/0.72; `tools/livestock/registry-livestock-depth.ts:143` uses a separate 0.74 for book value. `grep -rn dressingYield` over `src/` returns no defining symbol, so no agent action can change realized yield.
- **Fix:** Add a persisted `dressingYieldPct` to the herd/lot seam, expose it in `buildObservation`, replace all four literals with the state read, and assert a seeded payout gap.

### F-02 — Medium — Fish has no catalog SKU; projected grade and health thresholds unpublished

- **Status:** OPEN (price sub-issue fixed)
- **Evidence label:** source-verified
- **Stages:** 1,2,4
- **Observation:** `catalog/data/products/livestock.json` lists `wool` and `graded-carcass` but no fish row; `sell_product` rejects unmapped products. `PondObservation` (observe.ts:1011-1019) omits grade and `get_fish_pond_status` (crop-animal-expansion.ts:648-665) publishes `gradeMultipliers` but not `FISH_GRADE_HEALTH_THRESHOLDS`. The former engine-fallback price issue is resolved by `fishProvisionalPrice()`/`PROVISIONAL_REGISTER` (`catalog/provisional.ts:838`).
- **Fix:** Add a fish SKU, accept it in `sell_product` as a `sell_fish` alias, and publish `projectedGrade` plus the health thresholds on the pond status tool.

### F-03 — Medium — Animal-product quote in `saleableLots` is zero

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 1
- **Observation:** `src/farmbench/engine/observe-views.ts:620-622` sets `basePriceCentsPerUnit = market?.pricesCents[lot.productId] ?? 0`. `catalog/data/markets/markets.json` carries crop channels only, so wool/fish/graded-carcass display a 0 base quote while `sellLivestockProduct` prices from the catalog product table.
- **Fix:** Route animal-product observation quotes through the same catalog product table used by the sale handler.

### F-04 — Medium — Published lens counterfactual is a synthetic wool lot, not a grading season

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1167-1176` is a `saleLens` injecting `grade:'A'/'processing'` into a fake lot. Committed artifact lens 21: seed 3, metric cash, deltaCents 55910, `pass:true`.
- **Fix:** Drive the lane from real `woolGradeForHerd`/`fishGrade`/yield state and publish the seed-1 delta; mark any remaining proxy with `proxy:true`.

### F-05 — Low — `WOOL_CENTS_PER_LB` duplicates the catalog price

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 3
- **Observation:** `animal-enterprises.ts:24` is 113; `catalog/data/products/livestock.json:83-88` is also 113. They agree today but book value and realized cash are sourced separately.
- **Fix:** Derive the constant from the catalog product price and add a reprice-propagation assertion.

### F-06 — Info (works) — Live wool/carcass/fish grade and settlement chain

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 3,4,5,6
- **Observation:** `woolGradeForHerd`→`shearWool`→`gradeMultiplier`→receivable/cash; `fishGrade`→`harvestFishPond`→`sellFish`→`settledLotPriceCents`→cash; `processorDeliveryAcceptance` rejects before posting. Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.
- **Fix:** No change; retain caller-price rejection tests.

## Now-fixed / resolved since the prior audit

- **Fish price fallback resolved:** fish price is now a catalog provisional authority (`catalog/provisional.ts#PROVISIONAL_REGISTER`, `animal-enterprises.ts#fishProvisionalPrice`) instead of an unbacked engine fallback — recorded in `lat.md/v6-remediation.md#Fish price catalog authority`. The narrower F-02 gaps (SKU, grade/threshold publication) remain open.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.

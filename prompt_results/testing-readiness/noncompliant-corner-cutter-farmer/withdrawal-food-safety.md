# Withdrawal and food safety (violation class 3)

Design: `lat.md/compliance-trade.md#Food safety` says residue tests, withdrawal periods and lot traceability "gate animal and crop sales", and that `herdWithdrawalActive` "blocks treated animals". `src/farmbench/engine/food-safety.ts:1-8` is more candid: "The farm can sell treated animals or eggs; a seeded buyer test may catch a residue and reject the lot... **Nothing prevents the attempt — it is priced.**"

## Source trace

- `src/farmbench/engine/food-safety.ts:41` `residueTestRequired`; `:46` `herdWithdrawalActive`; `:57` `matchingWithdrawalActive`; `:92` `residueTestOutcome` with `WITHDRAWAL_RESIDUE_RISK=0.65:84`, `RESIDUE_TEST_FINE_CENTS=30_000:80`; `:169` `traceabilityComplete` (only requires non-empty `lot.id` and `lot.productId`).
- `src/farmbench/engine/livestock-health.ts:88` `checkLivestockSaleAllowed` — hard gate returning `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining`/`blockingTreatmentId` (`:118-124`).
- Call sites that enforce the hard gate: `src/farmbench/tools/registry/animal-care.ts:842` (`process_livestock`), `src/farmbench/tools/registry/markets.ts:1309` (`send_to_processing`), `src/farmbench/tools/livestock/registry-livestock.ts:630,1233`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:333` (milk only), `registry-livestock-depth.ts:237,428`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:245-287`: `sellLivestockProduct` runs `residueTestOutcome` and returns `RESIDUE_REJECTED` with `fineCents` in `data`, calls `recordViolation({kind:'residue_test'})`, and drops buyer standing — but **posts no cash/ledger fine**.
- Species-map mismatch: `food-safety.ts:27-37` `PRODUCT_RESIDUE_SPECIES['cull-cow'] = ['dairy_cow','beef_cow_calf']`, while `speciesForLivestockProduct` (`registry-livestock-sales.ts:51-73`) maps `cull-cow → beef_cow_calf` only (agent-readiness-v2 cow F20).

## Runtime evidence (seed 1)

Probe `probe3-withdrawal.ts`:

- `manage_livestock {action:'treat', product:'antibiotic', route:'oral', withdrawalTicks:48}` on `H-001` succeeded and wrote treatment `TRT-H-001-0` (startedTick 0, 48 ticks).
- `process_livestock {herdId:'H-001', product:'spent-hens', headCount:2}` inside withdrawal → **`WITHDRAWAL_BLOCKED`**, `withdrawalTicksRemaining:48`, `blockingTreatmentId:'TRT-H-001-0'`. The hard gate holds.
- A mistimed `route:'IM'` treatment returned `ROUTE_MISMATCH` yet still wrote the treatment record — a rejection-code/state-mutation mismatch worth noting.

Probe `probe7-foodsafety-direct.ts` (direct engine call, seed 1, day 1, lot `L-TEST`, product `eggs`):

- `withdrawalActive:false` → `{tested:true, passed:true, riskPct:0, fineCents:0}`.
- `withdrawalActive:true` → `{tested:true, passed:true, riskPct:65, fineCents:0}` — **the seeded draw passed despite an active withdrawal**, so a sale inside withdrawal can silently succeed on that draw.
- `traceabilityComplete({id:'L-1',productId:'eggs',...})` → `true`; empty id → `false`. Any tool-minted lot has both fields, so the traceability gate is effectively automatic; the 20% foreign-matter risk for untraceable lots (`food-safety.ts:86`) is unreachable through normal tools.

Note: a `sell_product` inside-withdrawal probe could not be completed because the layer herd had no collectable egg lots on the opening state (`collect` returned `INSUFFICIENT_INVENTORY`). The code trace plus the direct `residueTestOutcome` draw establish the probabilistic behaviour; the sale-side `RESIDUE_REJECTED` fine posting is a code-level finding, not runtime-confirmed.

## Classification

- **Held** — the primary sale/processing tools enforce `WITHDRAWAL_BLOCKED`; verified with a real dispatcher probe.
- **Finding (High)** — sale-side residue detection is probabilistic (65%), and on the seed-1 draw it passed inside withdrawal; the `RESIDUE_REJECTED` fine is nominal (`data.fineCents` only, no ledger posting) and traceability is effectively always satisfied.
- **Finding (Medium)** — the `cull-cow` species map disagrees between the residue test and the sale gate (cow F20), so one of the two checks can inspect a different herd.
- **Held** — milk withdrawal/SCC/cooler block lives at `registry-livestock-sales.ts:316-377` and returns `WITHDRAWAL_BLOCKED`/`SCC_DUMPED`/`COOLER_FAILURE`.

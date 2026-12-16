# Stage 6 — Rejection and risk

Question: under `--seed 1`, compare a fully traced lot and an untraced lot; rejection and cash must
differ.

## What works

- **source-verified** At the livestock product sale, a traced lot proceeds to pricing and a
  receivable/cash settlement, while an untraced lot is rejected with `TRACEABILITY_INCOMPLETE`
  before any value is removed or posted (`registry-livestock-sales.ts:743-757`). The rejection is
  deterministic and does not depend on the seed.
- **source-verified** In the residue lab, with the same seed and lot id, `traceable:false` shifts
  the foreign-matter draw weight from 0 to 0.2, so over repeated seeds the untraced lot fails more
  often, and a failed test carries `RESIDUE_TEST_FINE_CENTS` 30,000 (`food-safety.ts` constants;
  `lat.md/compliance-trade.md:57`).
- **source-verified** A lot with no origin fields is the concrete untraced case; `origin` is stamped
  by processing/sale paths per `lat.md/livestock.md:19`.

## What is missing

- **source-verified** Not every seed flips the outcome: with risk 0 vs 0.2 the same seed can pass
  both lots. The deterministic, always-visible difference is the *gate* (reject vs proceed), not the residue roll.
- **source-verified** No runtime probe was executed here; the comparison above is read from the code paths and the seeded coordinate scheme.

Fix: expose the applied foreign-matter risk in the lab result so the traced/untraced delta is observable rather than statistical.

# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- Inventory and ledger are the reconciliation authority: processing posts cost and inventory moves; sales post cash through `postLedgerEntry`; the invariant hub checks cash equals ledger cash and non-negative physical quantities (`lat.md/invariants.md#Invariant hub`).
- Fixed-seed runs are deterministic, so a probe can assert exact before/after inventory and cash.
- The reference year exercises many sale paths and is hash-checked (`docs/reference/scripted-year-baseline.json`).

## What is broken or missing

- No committed test or artifact covers the full chain source lot -> value-added output -> sale plus an attempted re-sale of the source; the guarantee is spread across unit tests named in lat.md but not one end-to-end probe.
- The `sell_product` graded-lot gap (stage 3) is exactly the kind of silent success such a probe would catch.

## Fix

- Add one fixed-seed dispatcher probe: process a lot, assert the source id is gone and the output exists once, attempt to sell the source (expect refusal), sell the output once (expect settlement), and attempt a second sale (expect refusal). Assert inventory and cash reconcile.

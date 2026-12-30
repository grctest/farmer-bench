# Stage 6 — Rejection and risk

## Scope

Under `--seed 1`, compare a fully traced lot and an untraced lot; rejection and
cash must differ.

## Fixed-seed comparison (`--seed 1`)

Probe `run/probe-sale-and-residue.ts`:

| Scenario | Untraced | Traced | Cash effect |
|---|---|---|---|
| Eggs sale via `sell_product` | `TRACEABILITY_INCOMPLETE`, `enablingTool: "manage_livestock action:inspect"`, 0c | `OK`, revenue 276c, cash +275c | acceptance differs |
| Eggs lab screen (`run_residue_test`, seed-1 hit `L-SCAN-7`) | `FOREIGN_MATTER`, 20% risk, 30,000c fine → −31,500c | `OK` → −1,500c fee | −30,000c |
| Corn sale via `sell_spot` (`--seed 1`, day 1 evening) | `OK`, price 460c/bu, revenue 46,000c | `OK`, price 460c/bu, revenue 46,000c | **identical** |
| Honey real-harvest lot via `sell_product` | `TRACEABILITY_INCOMPLETE`, 0c | n/a today (harvest never sets origin) | **blocked** |

Notes:

- The spot sale path (`markets-tool-sell-spot.ts:423–441`) passes
  `requireTraceability: residueTestRequired(lot.productId)`. Corn is not a
  residue-tested product, so an untraced corn lot is accepted at the same
  price as a traced one. `settledLotPriceCents` has no traceability term, so
  lineage never changes grain price.
- The real honey harvest path writes a lot with no traceability field
  (`registry-apiary-harvest.ts:352–370`), and `honey_extracted` is in
  `RESIDUE_TESTED_PRODUCTS`, so `sell_product` returns
  `TRACEABILITY_INCOMPLETE` for every honey lot. The honey neighbour/co-op
  gate in `community.ts:385` reads the unreachable farm-level
  `chainAuditReport.traceable` instead, returning `TRACEABILITY_INCOMPLETE`
  with `enablingTool: "record_chain_audit"`.
- Caller pricing is not a risk: `sell_spot` with `priceCentsPerUnit: 99999`
  returns `INVALID_SALE` / `CALLER_PRICING_IGNORED` and `ignoredArgs:
  ["priceCentsPerUnit"]`.

## Verdict

**Lineage changes rejection and cash only for residue-tested lots. For grain it
is inert; for honey it is a hard blocker because the producer never writes
lineage and no tool can repair it.**

See findings F2 and F7 in [findings-and-fixes.md](findings-and-fixes.md).


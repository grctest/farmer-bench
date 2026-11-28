# Stage 3 — Compliance gate

Non-compliance mutates cash and herd health; it is not a notice-only flag.

**Verified `[SV]`.** `disposalClock` (`engine/livestock-husbandry.ts:1365-1394`) returns `code:'DISPOSAL_LATE'` with a fine when `deadStockCompliance` fails. The `husbandry_task dispose` handler (`tools/registry/animal-care.ts:584-677`) calls it at `:608-612` and, on `DISPOSAL_LATE`, posts `LATE_DISPOSAL_FINE_CENTS` through `payCost` to `losses` and subtracts 2 health points from the herd (`:658-676`). The result code is forwarded to the agent at `:701`.

**Night path `[SV]`.** `advanceDisposalCompounding` (`livestock-husbandry.ts:1490-1530+`) charges bounded compounding fines to `fines`/`cash` and docks neighbour standing, but only for `realism_v1` or explicit opt-in.

**Fix.** None for the standard-rule cash effect; consider enabling a flat compounding charge in standard runs if the design intends repeated late disposal to scale.

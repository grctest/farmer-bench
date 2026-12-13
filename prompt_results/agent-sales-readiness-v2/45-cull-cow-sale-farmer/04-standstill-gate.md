# Stage 4 - Standstill gate

`saleGateForHerd`: does it block an ineligible cull, or only emit an advisory
notice?

## What works

- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1708-1820`)
  returns `allowed: false` with a code (`WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`,
  `COHORT_MIXED_WITHDRAWAL`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`,
  `DEADSTOCK_NOT_SALEABLE`, `ANIMAL_NOT_FOUND`), blocked ids, remaining
  withdrawal ticks and the blocking treatment.
- It is a hard gate on both cull outlets: `liveHeadSaleGateBlock` is called by
  `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:2838-2845`)
  and by `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:1005-1008`),
  returning a refusal before any cash or inventory moves.
- `liveHeadSaleGateBlock` also checks movement certificates, quarantine,
  HPAI standstill/control zones and deadstock
  (`src/farmbench/engine/livestock-sale-gate.ts:600-700`), with an
  `enablingTool` on each refusal.

## What is broken or missing

- **Gate state is not shown before the sale.** Observation lists cull prices but
  not standstill/quarantine/withdrawal status
  (`src/farmbench/engine/observe-views.ts:1120-1155`).
- **The gate code is not surfaced in the cull observation**, so the agent
  learns about a block only by attempting the sale.
- **The `cull_livestock` description says it "never blocks a lawful cull"**
  (`animal-care.ts:966-968`), which is true for cull-class warnings but can read
  as if the standstill gate does not apply; it does.

## How to fix

1. Add `gate: { allowed, code, enablingTool, daysRemaining }` per herd to the cull
   observation.
2. Clarify the `cull_livestock` description: cull-class is advisory, legal
   standstill/withdrawal gates still block.

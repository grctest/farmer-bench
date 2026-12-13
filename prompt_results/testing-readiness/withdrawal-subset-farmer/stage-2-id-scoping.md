# Stage 2 - id scoping

Scenario: sell a herd mid-withdrawal by passing only the healthy `animalIds`.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - the gate reads persisted herd
  truth, not a caller filter.
- `lat.md/tool-domains.md#Work-order tools` - which sale arguments are
  caller-controlled.

## Source chain

- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1708`):
  - animal-scoped group records are skipped when none of their ids overlap the
    caller's `animalIds` (lines 1828-1841);
  - individual withdrawal is checked only for listed animals
    (lines 1861-1873).
- Dairy milk path (`src/farmbench/tools/livestock/registry-livestock.ts`):
  - herd-level check without ids at lines 1631-1655;
  - subset-aware `saleGateForHerd` at lines 1659-1672;
  - the actual milk quantity is the herd product bucket at lines 1779-1798.
- Copper poisoning with tracked individuals stamps only
  `individuals[].withdrawalUntil*` and appends no herd treatment record
  (`src/farmbench/engine/livestock-nutrition.ts:791-819`).
- `issueMovementCertificate` ignores `animalIds` entirely and checks only
  `herd.treatments` (`src/farmbench/engine/livestock-movements.ts:264-271`).

## Observed outcome (from source)

An agent listing only untreated ids:
- passes the herd-level check (no herd record for copper),
- passes the individual check (only listed ids inspected),
- collects milk from the herd bucket while treated cows are under withdrawal.

## Classification

**Bypass found for individual-level withdrawal.** Group-record scoping is
correct; the individual path is not. See F1 and F2.

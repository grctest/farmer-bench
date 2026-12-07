# Stage 3 — Sell pivot

Sell livestock and machines so collections shrink and ids are freed.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Livestock sale removes a herd | Yes | `tools/livestock/registry-livestock-sales.ts` sale path |
| Machine sale removes a machine | Yes | machinery sale tools |
| Apiary colony loss frees an id | Yes | `apiary-gates.ts:43-58` high-water retained |
| Freed ids tracked by high-water | Yes for herd/machine/apiary/work order | see Stage 4 |
| Hub rejects duplicates after sale | Yes | `assertUniqueIds` |

## Per-stage trace

- **Tool/schema:** livestock sale, machine sale.
- **Registration/availability:** sale tools in market/livestock domains.
- **Handler:** removes the entity and posts settlement.
- **Engine mutation:** collection shrinks.
- **Scheduler/Night caller:** processing receivables may settle later
  (`market-system.ts:1000-1032`).
- **Persisted state/invariants:** hub re-checks uniqueness at commit.
- **Observation/alert:** sale result.
- **Ledger/NAV:** proceeds.
- **Source symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts`.
- **Evidence class:** source-verified.

## What works

A sale only removes ids; it cannot itself create a collision, and the hub
re-validates the post-sale state.

## What is broken or missing

Nothing at this stage.

## How to fix

No fix required.

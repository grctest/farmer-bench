# Stage 3 - Lay-up action

Question: can the agent fog and store machines at a real cost?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The tool is real and priced.** `lay_up_machine` (order 72.8, phase `M/A/E`, `src/farmbench/tools/registry/machinery-logistics.ts:1564-1800`) validates the machine, refuses `ALREADY_LAID_UP`, checks a covered shed (`coveredShedForLayUp`, `:1535-1561` with `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`), checks cash (`INSUFFICIENT_FUNDS` + `borrow_operating_line`), refuses `MACHINE_BUSY`, then posts `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS` 8,500 (`src/farmbench/engine/machinery-system.ts:2390`), stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, and for sprayers `sprayerLayUp` with tank drained and chemicals segregated, draining real boom residue if present.
- **The notice is emitted** with a unique id and the `MACHINE_LAY_UP_NOTICE` code (`machinery-logistics.ts:1734-1750`).
- **A dry-run preview exists** (`PREVIEW_ONLY` with cost, day and daysUntilFreeze, `:1661-1690`).
- **Recovery paths exist:** `unlay_machine` charges 8,500 again to return to service (`:1803-1934`), and `draw_machine_from_layup` clears the stamps for free (`:1936-2010`).
- **The automatic Night pass is a second, no-tool path** with the same cost and shed gate (`src/farmbench/engine/machinery-system.ts:2476-2595`).

## What is broken or missing

1. **The automatic pass ignores the agent.** `const automatic = true` (`machinery-system.ts:2477`) makes the request branch unreachable; the machine is stored and charged without a request (EWL-01).
2. **`applyMachineLayUp` is private** (not exported), so the Night policy cannot be invoked or tested directly through the engine API - the prompt's remaining caveat.
3. **Two implementations diverge.** The Night pass skips `outOfService` machines (`:2514-2516`) while the tool can store them; the tool refuses `MACHINE_BUSY` while the Night pass silently skips busy machines; the tool refuses on low cash while the Night pass does not (EWL-03, EWL-05).
4. **The cost is charged from `repairs`** (a maintenance expense) rather than a storage/overhead account - cosmetic accounting choice, but it inflates repair expense.
5. **Two recovery prices for one outcome:** `unlay_machine` (8,500) versus `draw_machine_from_layup` (free) - the description does not say when to use which.

## Fixes

- Export one `layUpMachine` routine and call it from both the tool and the Night pass with identical guards (funds, shed, busy, out-of-service) and an explicit `automatic` policy flag.
- Document `unlay_machine` vs `draw_machine_from_layup` (paid reversal vs free draw-out) and when each is appropriate.
- Use a storage/overhead ledger account for the storage-prep cost.

# Stage 6 - Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The cost is settled once per machine-year.** Both the tool (`src/farmbench/tools/registry/machinery-logistics.ts:1687-1705`) and the Night pass (`src/farmbench/engine/machinery-system.ts:2530-2545`) post a balanced `repairs` debit / `cash` credit of 8,500 cents; the year stamp prevents a second charge (`layUpProtectionActive`, `:2423-2438`).
- **Damage avoided is priced in NAV.** Cold-soak writes condition and resale through `withRecomputedResale` (`machinery-system.ts:2676-2687`), and machinery resale is a NAV component; the structure-condition write-down path is separate.
- **The comparator exists:** `machineColdExposureComparator` publishes exposed-vs-laid-up loss as observation only (`src/farmbench/engine/machinery.ts`, per `lat.md/environmental-systems.md:41`), so an agent can see the trade in principle.
- **Shed cover is a real capital asset:** `SHED_SQ_FT_PER_IMPLEMENT` bounds occupancy and a failed shed stops protection (`machinery-system.ts:2442-2474`).

## What is broken or missing

1. **The Night pass has no cash guard.** It posts through `applyEffects` (`src/farmbench/engine/effects.ts:126-141`), which has no funds check, so a cash-short farm can drive cash negative at Night while the identical tool call refuses with `INSUFFICIENT_FUNDS` (EWL-03).
2. **The cost is charged even when the machine is not really idle.** The Night pass skips busy and out-of-service machines but stores everything else in the freeze window, including machines the agent may want available for winter hauling; there is no opt-out (EWL-01).
3. **The avoided-loss figure is not published per machine.** The comparator is advisory, and no row shows "8,500 c cost vs expected X c avoided" for this machine and this shed.
4. **The cost lands in `repairs`**, mixing storage prep with repair expense in the same account (`machinery-system.ts:2537-2542`).

## Fixes

- Add a funds guard (or a deferral notice) to the Night lay-up posting, sharing one routine with the tool (EWL-03).
- Publish a per-machine cost/benefit row (storage cost, expected exposure loss at current temperature, net) in the status tool or the comparator.
- Post storage prep to a storage/overhead account, not `repairs`.
- Add a per-machine `skipAutoLayUp` so the agent can keep a machine available without paying and without losing protection it explicitly requested.

# Stage 5 — Tool exposure

**Question:** can the agent invoke storage and drying tools through the public
dispatcher before a sale?

## What the source shows

- `src/farmbench/tools/registry/storage.ts#storageToolEntries` registers the
  storage actions, including `store_grain`, `dry_batch`, `bin_prep`, `bait`,
  `transfer`, `hold_flowers` and `bin_prep_status`.
- `tools/registry/logistics.ts#logisticsToolEntries` registers `haul_load`,
  `schedule_delivery`, `settle_elevator` and `get_elevator_matrix`.
- `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` registers
  `sell_spot`.
- All are standard registry entries, phase-gated `M/A/E` where appropriate, and
  reachable through `invokeTool`.

## Verdict

**Works.** Storage, drying and sale are all agent-invocable before settlement.
No gap.

## Evidence

Source-verified: `tools/registry/storage.ts#storageToolEntries`,
`tools/registry/logistics.ts#logisticsToolEntries`.

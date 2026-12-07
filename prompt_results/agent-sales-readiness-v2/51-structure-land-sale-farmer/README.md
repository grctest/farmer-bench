# 51 - The structure-land-sale farmer

## Entity
Agent that tries to sell a structure and a parcel, checks the growing-crop block,
computes gain and closing costs, and reconciles proceeds to cash and NAV.

## Overall verdict: **Partially functional**
- **Technical support: Fully functional.** Both `sell_structure` and `sell_land`
  exist, are registered, engine-priced and post to the ledger.
- **Economic result: Partially functional.** Structures NAV is carried at the
  full-condition basis while the sale realises condition-scaled value minus
  commission and transport; and a below-basis land sale does not post its
  capital loss, stranding basis in the land ledger.

## Premise check (the prompt premise is stale)
- "No dedicated structure sale tool" - **false**: `sell_structure` exists at
  `src/farmbench/tools/registry/structures.ts:137` and is documented in
  `tool-plumbing.md:109-121`.
- "Land sales blocked under a growing crop" - **partly true**: only a stand that
  is neither `failed` nor `perennial` blocks, with an explicit
  `CROP_STAND_BLOCKS_SALE` and enabling `terminate_crop`/`harvest_field`
  (`leases.ts:216-221,1045-1065`).

## Stage index
- [stage-1-2-orientation-structure.md](stage-1-2-orientation-structure.md)
- [stage-3-4-land-tool-crop-block.md](stage-3-4-land-tool-crop-block.md)
- [stage-5-6-gain-costs-nav.md](stage-5-6-gain-costs-nav.md)
- [stage-7-8-ticket-evidence.md](stage-7-8-ticket-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days;
runtime **not re-probed**.

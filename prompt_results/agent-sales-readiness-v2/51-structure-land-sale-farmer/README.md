# 51 - The structure-land-sale farmer

## Entity
Agent that tries to sell a structure and a parcel, checks the growing-crop block,
computes gain and closing costs, and reconciles proceeds to cash and NAV.

## Overall verdict: **Partially functional**
- **Technical support: Fully functional.** Both `sell_structure` and `sell_land`
  exist, are registered, engine-priced and post to the ledger.
- **Economic result: Partially functional.** A below-basis land sale does not
  post its capital loss, stranding basis in the land ledger; selling a mortgaged
  parcel leaves the term loan outstanding while paying out the full proceeds;
  and every structure sale pays commission plus transport against its carrying
  basis. (The structures NAV basis mismatch originally claimed here was
  invalidated - holding NAV already nets the condition write-down through
  `environmentalQuality`.)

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

## Enhancement pass
Verdict unchanged: **Partially functional** -> **Partially functional**. Re-verified: 4 confirmed (LS-1, LS-3, LS-4, LS-5), 0 corrected, 1 invalidated (LS-2 - holding NAV already nets the structure condition write-down through `environmentalQuality`), 2 new (NEW-01 mortgaged-parcel sale keeps the term loan; NEW-02 structure write-down inconsistent with the bucket basis). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

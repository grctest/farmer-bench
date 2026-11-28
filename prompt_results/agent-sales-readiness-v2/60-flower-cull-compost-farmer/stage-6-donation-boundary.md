# Stage 6: Donation boundary — The flower-cull-compost farmer

**Stage verdict: works-with-gap.** An unsound cull lot is now blocked at the food-bank outlet, but the rejection surfaces as a harness error instead of the named `UNSOUND_LOT` code.

## Intent from the design docs
`lat.md/community-welfare.md#Community and welfare#Community standing#Food-bank donation outlet` says the outlet must not accept unsound cull flowers; `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` defines the block.

## What the current source actually does
- **runtime-probed:** `donate {neighbourId:"neighbour-foodbank", product:"cut_flowers", lotId:"CULL-1", quantity:10, actingAs:"W-owner"}` leaves cash and standing unchanged, but the dispatcher returns `HARNESS_ERROR` with `reason:"tool donate returned unregistered result code UNSOUND_LOT"` instead of a named rejection with `enablingTool:"sample_lot"`.
- **source-verified:** `src/farmbench/engine/food-safety.ts:408-417` added `cull` to `UNSOUND_LOT_GRADES`; `:438-461` `lotConsumptionBlock` returns `UNSOUND_LOT`; `src/farmbench/tools/registry/community.ts:1266-1279` forwards that code to the dispatcher.
- **source-verified:** `src/farmbench/tools/tool-codes.ts` does not register `UNSOUND_LOT`, and `src/farmbench/runner/dispatcher.ts:1460-1469` converts unregistered codes to `HARNESS_ERROR`. The safety gate works; the tool-code vocabulary is missing.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60b.ts`
- Seed: `1`
- Observed ledger delta: cash 0, standing unchanged; rejection misclassified as HARNESS_ERROR
- Source symbols inspected: `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`, `#lotConsumptionBlock`, `src/farmbench/tools/registry/community.ts#donate:1266-1279`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/dispatcher.ts:1460-1469`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

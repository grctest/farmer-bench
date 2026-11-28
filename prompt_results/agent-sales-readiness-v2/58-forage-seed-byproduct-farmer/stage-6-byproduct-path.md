# Stage 6: Byproduct path — The forage-seed-byproduct farmer

**Stage verdict: works-by-design.** There is no live byproduct sale branch; the livestock-product tool refuses non-livestock products and the gate refuses seed/digestate.

## Intent from the design docs
`lat.md/marketing-channels.md` describes byproduct sale paths; the prompt asks whether a byproduct branch no-ops.

## What the current source actually does
- **source-verified:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:403-418` has no byproduct branch for non-livestock products; `byproductSaleGate` is the shared gate.
- **runtime-probed:** `sell_forage` with a non-hay/silage product is rejected `VALIDATION_ERROR`; the dispatcher exposes no byproduct-specific sale tool.
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts:299` is called by `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:345-357`) and other sale tools, so the refusal is enforced at every owned outlet.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash 0; byproduct sale refused by named gate
- Source symbols inspected: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`, `src/farmbench/tools/registry/market-channels.ts#sell_direct`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

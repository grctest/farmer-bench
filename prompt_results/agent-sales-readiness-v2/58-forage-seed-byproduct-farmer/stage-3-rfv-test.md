# Stage 3: RFV test — The forage-seed-byproduct farmer

**Stage verdict: works.** A tested RFV changes the settled price through persisted lot state; the test is not advisory.

## Intent from the design docs
`lat.md/crops.md#Forage enterprise` describes RFV testing; `lat.md/marketing-channels.md` describes the forage quote.

## What the current source actually does
- **runtime-probed:** seed-1 injected lots with `testedRfv:80` and `testedRfv:130` settled at 14c/kg and 22c/kg respectively for the same 100 kg and 100c/kg book value — RFV moves price.
- **source-verified:** `src/farmbench/tools/registry/markets.ts:587-604` reads `lot.testedRfv`, clamps it to 0.6–1.2× catalog price and feeds `settledLotPriceCents`; `src/farmbench/engine/forage.ts#testForageLot` persists the tested value with a delayed noisy result.
- **source-verified:** the test tool is exposed via `manage_forage action:"test"` at `src/farmbench/tools/registry-work-order-forage.ts:74-84`, so an agent can order it before sale.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: price 14c/kg (RFV 80) vs 22c/kg (RFV 130); cash +1,400 / +2,200
- Source symbols inspected: `src/farmbench/engine/forage.ts#testForageLot`, `src/farmbench/tools/registry/markets.ts#sell_forage:587-604`, `src/farmbench/tools/registry-work-order-forage.ts#manage_forage`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

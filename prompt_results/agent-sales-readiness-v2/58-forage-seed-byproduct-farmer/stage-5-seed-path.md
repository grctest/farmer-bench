# Stage 5: Seed path — The forage-seed-byproduct farmer

**Stage verdict: works-by-design.** Seed is buy-only: a deposit is a cost and `byproductSaleGate` refuses seed at every owned sale path.

## Intent from the design docs
`lat.md/catalog-domains.md#Products, markets, and finance` describes seed catalog entries; the prompt asks whether any tool sells seed.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate:299-322` returns `NOT_SELLABLE` for `isSeedProductId(productId)` with `enablingTool:"order_input"`, and for digestate with `enablingTool:"apply_digestate"`.
- **source-verified:** `src/farmbench/engine/input-market.ts#seedOrderDepositCents:296-303` prices the order deposit as a cost; no catalog product or tool exposes a seed sale.
- **runtime-probed:** the dispatcher tool inventory contains no `sell_seed` (verified by tool-name enumeration); the absence is by design and recorded as Info, not a defect.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no seed sale tool reachable
- Source symbols inspected: `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`, `src/farmbench/tools/registry/markets.ts#sell_forage`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

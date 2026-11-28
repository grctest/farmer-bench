# Stage 7: Settlement ticket — The forage-seed-byproduct farmer

**Stage verdict: works.** Hay posts real cash and debits inventory; no phantom seed/byproduct revenue is created.

## Intent from the design docs
`lat.md/scoring.md#Optional NAV buckets and settlement posting` and `lat.md/enterprise-economics.md#Chains and sale paths` require cash value flow with a matching inventory debit.

## What the current source actually does
- **runtime-probed:** the two hay sales produced cash +3,600 total and `other_income`-style sale revenue with matching 100 kg inventory debits; no seed or byproduct ledger entry appeared.
- **source-verified:** `sellSpotLot` posts the cash/revenue and inventory entries in one state transition; `src/farmbench/tools/registry/markets.ts#sell_forage:624-634` is the live caller.
- **source-verified:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` is the lower-of-book-and-quote authority, so a booked lot value cannot lift a caller price.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash +3,600 total; inventory -200 kg; no phantom revenue
- Source symbols inspected: `src/farmbench/engine/market-sale-paths.ts#sellSpotLot`, `#settledLotPriceCents`, `src/farmbench/tools/registry/markets.ts#sell_forage`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

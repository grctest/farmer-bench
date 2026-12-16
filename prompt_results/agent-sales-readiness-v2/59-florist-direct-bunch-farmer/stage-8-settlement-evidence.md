# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts` sale branch (`:1258-1383`), `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/scoring.ts#computeNav`.

## What works

On a successful florist sale the engine posts: cash debit for the settled revenue (through `sellSpotLot`, with the bunch lot debited from inventory), a separate labour debit to `cash`/`labor`, a persisted standing update and a buyer-sale record. The result reports `priceCentsPerUnit`, `standing`, `nextStanding`, `labourCents`, `revenueCents`, `saleUnit`, `counterKey`, `grade`, `ignoredArgs` and `remainingCapacity`. Over a 365-day year the premium net of labour is therefore a real cash/receivable effect with a matching inventory debit, and a forged caller price or grade is rejected/ignored with balances unchanged.

## What is broken

No settlement defect beyond stages 3, 5, 6 and 7. The value flow lands; the premium sign, wage basis and counterparty identity are the inaccuracies.

## Fix

See F59-1..F59-4.

# Stage 1 - Orientation

**Question:** do observation and market reads expose contract state, fee bands and claim evidence requirements?

## What works (source-verified)

- `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:725-780`) returns every contract with its terms, live spot, forward offer, the full fee-band menu, a force-majeure claim status and enabling tools for roll/cancel.
- `get_contract_settlement` (`quotes.ts:781-820`) returns variant, price, delivered/shrunk/dried quantities, shortfall, settlement cents, receivable and status.
- Observation's contracts slice publishes fee bands, settlement receipts, default markers and `appealEvidenceReady` (`src/farmbench/engine/observe-views.ts:1465-1495`).
- Force-majeure evidence is readable: `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:804`) reports the filed record and the claim status derived from it.
- `lat.md/marketing-channels.md` (`Forward contracts and collections`), `lat.md/compliance-trade` and `lat.md/events-markets` describe the same rails.

## What is broken or missing for an agent

- **Fee bands include fees that are never charged (R36-06).** `hta_lock` and `basis_lock` are quoted in the menu and observation but no path posts them (see [stage-03-fee-bands.md](stage-03-fee-bands.md)).
- **The min-price floor is not labelled as a floor the roll can destroy.** `get_contract_terms` shows `priceCentsPerUnit` without saying that a roll overwrites it ([stage-04-roll.md](stage-04-roll.md)).
- **The force-majeure record has no date or expiry in the readout.** The agent cannot tell that a filing is permanent and farm-wide ([stage-06-force-majeure.md](stage-06-force-majeure.md)).

## How to fix

- Charge or remove the lock fees.
- Publish `floorCents` separately for min-price contracts and preserve it on roll.
- Publish the force-majeure window/expiry with the record.

## Evidence

- Source symbols: `get_contract_terms`, `get_force_majeure`, `contractFeeBandMenu`.
- Live-caller chain: `quotesToolEntries` -> `get_contract_terms` (`quotes.ts:725`) -> `state.market.contracts`.
- No dispatcher probe was run.

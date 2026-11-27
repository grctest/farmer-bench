# Stage 6 — Settlement

**Verdict: No dome-specific settlement.** The only route from extreme heat to bushels is the generic flowering-heat kill/factor; disaster assistance is not a dome feature here.

## Design intent

`lat.md/events-markets#Events` and `lat.md/crops#Yield and harvest` expect event impacts to flow into harvested bushels, revenue and any assistance; root `README.md` requires all profit claims to be recomputed.

## Traced caller chain

If a dome event were active: `isEventActive(state.events,'heat_dome',tick)` / `activeEventSeverity` → `agronomy.ts:1300-1324` heat factor or `:1404-1415` heat kill → `phenology.ts#advanceCropStandTick:633-669` → `crop-completion.ts:1339-1345,1662-1666` → lot value → NAV. Event-loss postings use `events.ts:420-440` for priced hazards.

## What works (source-verified)

- The generic heat-kill path sets `stage='failed'`, `dailyQuality=0` and `deathCause='heat'` (`agronomy.ts:1417-1431`), a real state mutation that removes a saleable lot.
- `eventLossCents` can post balanced ledger entries for priced hazards (`events.ts:420-440`), but those are asset/expense effects, not a crop-yield settlement.

## What is broken / missing for an AI agent (runtime / source)

- `[runtime-probed]` No `heat_dome` event exists on seeds 1–3 (Stage 3), so the settlement chain has no trigger in the example year.
- `eventLossCents` reads `EVENT_MAGNITUDES` and `compoundFactor` (`events-breadth.ts:120-140`), not `CALIBRATED_EXTREMES.heat_dome.severityBands`, so the dome's published impact bands never price a bushel loss or an assistance payment.
- No disaster-assistance tool/policy is wired to `heat_dome` (source scan of `events.ts`, `events-breadth.ts`, `crop-completion.ts`).

## How to fix

Route the dome severity band into the crop quality/settlement path (Stage 4 fix) and, if assistance is in scope, add a bounded claim tool keyed to an active `heat_dome` event with a published payment band and a ledger posting. Assert a fixed-seed dome season changes NAV.

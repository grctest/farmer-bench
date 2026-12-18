# Stage 7 — NAV reflection: does the removed machine and posted cash change the scored machinery bucket?

## Design intent

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth, `computeNav` is the holding mark, `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS`. `lat.md/glossary.md#State and scoring`: a haircut is a retained-value multiplier (machinery 0.75), never a percentage to subtract twice. `lat.md/machinery-labor.md#Acquisition and auctions`: machinery NAV and the as-of sale quote are known to be separate reads.

## The code chain

- Holding NAV: `src/farmbench/engine/scoring.ts#collectRawSums` sums `machine.resaleValueCents` into the machinery bucket (780–783); `computeNav` assembles it (1032–1038).
- Forced NAV: the same raw sum is haircut by `FORCED_LIQUIDATION_HAIRCUTS` (`machinery: 0.75` per `lat.md/design-decisions.md#Gameability resistance`).
- Sale: cash is posted to the ledger by `applyEffects` (which recomputes `finance.cashCents`), and `sellMachine` removes the machine from `state.machinery.machines` (equipment-acquisition.ts 78–99). No second NAV write exists.

## Probe evidence (seed 1)

| Point | NAV total | machinery bucket | cash |
| --- | --- | --- | --- |
| opening | 22,511,000 | 5,130,000 | 10,000,000 |
| after combine sale | 22,471,250 | 4,305,000 | 10,785,250 |
| after planter sale | 22,433,750 | 3,555,000 | 11,497,750 |

- Machinery drop after the combine = 825,000 = exactly its stored `resaleValueCents`.
- Cash rise = 785,250 = exactly the net proceeds.
- Total NAV delta = −39,750 = exactly commission 24,750 + transport 15,000.

So the sale is **NAV-real, not cosmetic**: the machine leaves the bucket, the cash arrives, and the only holding-NAV loss is the transaction friction (when the stored mark equals the engine quote).

## What works

- No double count: the machine is removed rather than re-marked, and cash is booked once.
- Forced-liquidation basis is coherent: selling at ~75% of the mark minus fees is roughly neutral in forced basis (it can be slightly positive when proceeds exceed the 0.75 haircut), never a hidden second haircut.
- Bankruptcy/terminal settlement reads the same ledger and state, so the sale appears in `run_opening`/terminal scoring without a special case.
- The sale changes no environmental-quality bucket, no growing-crop mark and no livestock mark; only machinery + cash move.

## What is broken or missing for an AI agent

1. **The NAV mark and the settlement quote are only guaranteed equal for machines without an acquisition stamp.** `withRecomputedResale` (machinery.ts:561–574) calls `realisticResaleValueCents` without `asOf`, which uses the hours proxy (`machineAgeYears`), while `sell_machine` passes `state.clock`, which prefers calendar age (`machineAgeYearsAt`, 1859–1890). For a stamped machine in a multi-year run the bucket can be higher or lower than the payable quote, so the "NAV delta = fees" reconciliation breaks. The probe's opening fleet has no stamps, which is why it reconciles exactly.
2. **No buyer standing, receivable, or deferred settlement exists for equipment.** Cash settles immediately; `COUNTERPARTY` has no dealer key (`src/farmbench/engine/reputation.ts` 16–40), so the sale cannot move standing and generates no receivable. That is standing-neutral by design (`lat.md/machinery-labor.md#Acquisition and auctions`), but it means the prompt's "cash, receivable, NAV or buyer-standing effect" can only ever be cash + NAV for this persona.
3. **Auction marks can disagree with auction settlement.** `sales.auctions.machines[].bookCents` uses `machineBookValueCents` (`observe-views.ts` 1507–1527), while `settle_machine_auction` passes `fullConditionValueCents` into `auctionRealisedGrossCents` (`machinery-auction.ts` 213–230). `lat.md/machinery-labor.md` acknowledges this. An agent choosing a reserve from the displayed mark can be wrong.

## How to fix

- Use one as-of basis for stored `resaleValueCents`, observation quotes and settlement (pass `state.clock` at every `withRecomputedResale` call, or remove acquisition-date aging from the sale quote). Then `NAV delta = proceeds − resaleValue` holds by construction and can be asserted.
- Make the auction observation call the same `auctionRealisedGrossCents`/`auctionHammerWithReserve` input chain as settlement instead of a separate book helper.
- If a standing/receivable dimension is wanted for equipment, add a dealer counterparty and a settlement path; otherwise record in the persona prompt that equipment sales are cash-only and standing-neutral.

# Stage 4 — First booking

`bookContractor` must commit a reservation and deduct crew days from the shared pool.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` — a physical pool cannot be bought away; `lat.md/compliance-trade.md#Specialty contracts and identity preservation` covers commitment penalties.

## Source-verified chain

- `engine/contractor-capacity.ts#bookContractor:352-415` validates positive integer `crewDays` (`:364-366`), rebuilds the week quote (`:367`), computes an adjusted remaining percentage (`:368`) and a **physical** free percentage from `bookedCrewDays + options.bookedCrewDays` (`:372-375`), and sets `availableCrewDays = min(floor(adjusted×pool), floor(physical×pool))` (`:376-379`).
- If the request fits, it returns a locked booking at the published rate with `cancellationPenaltyCents(rateCents, crewDays)` (`:380-397`). `offeredRateCents` is accepted but never used for allocation/pricing (`:344-351`).
- The tool persists the reservation as a `contractor_booking` scheduled item with `quantity: crewDays`, `amountCents: lockedCostCents`, `productId: service`, `dueDay/dueYearIndex` (`machinery.ts:2498-2532` and the term path). This state write is what later `contractorContext` calls read.

## Verdict

**Functional.** A successful booking locks rate/crew days and writes a scheduled row that immediately becomes drawdown for subsequent quotes; no offer price can create crew.

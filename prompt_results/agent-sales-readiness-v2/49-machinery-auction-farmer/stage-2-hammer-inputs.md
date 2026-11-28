# Stage 2 — Hammer inputs

Every named hammer input is live in the settlement path.

**Verified `[SV]`.** `auctionRealisedGrossCents` (`engine/machinery.ts:1560-1616`) multiplies `bookCents` by condition factor (`:1591`), hours factor `1/(1+hours/4000)` (`:1592`), age factor `1 - ageYears*0.04` floored at `AUCTION_MIN_AGE_FACTOR` (`:1594-1597`, using `machineAgeYearsAt` at `:1593`), and seeded noise from the `machinery.auction` RNG stream (`:1598-1606`). `settle_machine_auction` calls it at `tools/registry/machinery-auction.ts:186` with the stable full-condition basis `fullConditionValueCents(machine)` (`:185`), and the hammer decision at `:202`.

**Runtime `[RP]`.** Seed-1 `planter_8row` hammer was 980,900c with noise −0.0191 — condition, hours, age and noise combined; the book basis is engine-owned, not caller-supplied.

**Fix.** None.

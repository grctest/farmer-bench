# Stage 6 — Exit

**Question:** Can a block be removed or sold, and is any of the sunk establishment capital recoverable before the 365-day horizon ends?

**Answer:** Yes, partially: `remove_perennial_block` now exists, is callable, releases the NAV-bearing structure, and pays an age-based salvage (v1 F10 FIXED). But the salvage is a fixed fraction of cost, not a market sale, and removal is NAV-destructive — it removes the full-value structure and adds only 25–50% back as cash.

## Intended design

The docs list only establishment/prune/thin/status in `lat.md/crops#Orchard and perennial husbandry`, but they were updated for Wave B to say blocks "can be harvested into a saleable fruit lot or removed to release the capital." `lat.md/land-water#Parcels and ownership` documents `buy_land`/`sell_land` with `parcelClosingCostsCents` and `parcelCapitalGainCents`; `lat.md/scoring#NAV and outcomes` defines forced-liquidation haircuts for every asset bucket, implying each capital asset has a disposal path. Scope note: succession/ownership transfer is out of scope.

## What works now

- **FIXED (B-04): removal is implemented and exposed.** `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:435-496`) finds the field/block, computes an age-based salvage (`0.5 × block value` at age ≥ 3, else `0.25`), strips `perennialBlock` from the field (`:455-460`), filters out the `PERENNIAL-<fieldId>` structure (`:481-483`), and posts a balanced ledger entry (debit `cash`, credit `equipment`) with a capital-loss memo (`:462-474`). It is registered as `remove_perennial_block` (order 150.7, `src/farmbench/tools/registry/perennial-blocks.ts:142-160`). Probe on an aged apple block: `OK`, `salvageValueCents:36,000,000`, `removedStructureId:'PERENNIAL-F-001'`.
- A block can still be created only once per field; a second `establishBlock` returns `PRECONDITION_FAILED` (`src/farmbench/engine/perennial-blocks.ts:158-160`).
- Generic land and machinery exits still settle real cash (`sell_land`, `sell_machine`), but these do not touch `field.perennialBlock`.

## What is broken or missing now

1. **Removal is NAV-destructive (NEW, N-02).** `establishBlock` added a structure worth the full 72,000,000¢ cost. `removeBlock` deletes that entire structure from `state.structures` but credits only 36,000,000¢ of salvage cash (probe) — a net −36,000,000¢ NAV hit at age ≥ 3 (−54,000,000¢ if removed before age 3). The other half of the original `equipment` debit remains stranded in an account NAV never reads (`src/farmbench/engine/scoring.ts#collectRawSums` reads only receivables/prepaid from the ledger). Removal is a realizable cash exit, but it crystallizes a large, undisclosed capital loss.

2. **Salvage is a fixed schedule, not a market exit (still-open).** The 0.25/0.50 factors are hard-coded (`src/farmbench/engine/perennial-blocks.ts:448-454`); there is no `salvageValueCents`/`recoverableCents` in `get_perennial_status` (`registry:189-199`) and no block asset price that could be discovered by the agent before deciding.

3. **No forward/contract sale of a standing block (still-open).** Even in a hypothetical multi-year run, the block is not a `state.structures` item that `sell_structure` can price independently of removal — the only disposal is the built-in salvage.

4. **Bankruptcy is still a possible terminal exit (still-open).** With the opening balance and no credit, establishment fails `INSUFFICIENT_FUNDS`; the credit-funded apple run now survives to day 365 but ends deeply unprofitable (stage 7), so bankruptcy is no longer the immediate outcome as in v1.

## Exact fixes

- Make removal NAV-honest: post the salvage as a real disposal of the structure and either (a) carry a `perennialBlocks` NAV bucket whose balance is reduced by exactly the salvage, or (b) set salvage equal to the structure's current `resaleValueCents` so removal is NAV-neutral and any economic loss is reflected in the balance paid. Source: `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `#perennialBlockValueCents`; `src/farmbench/engine/scoring.ts#collectRawSums`.
- Add `salvageValueCents` and `age` to `get_perennial_status` data so the agent can compare recoverable value against cost before committing or exiting.
- Add a `sell_perennial_block`/contract settlement at a catalog-derived price if a real secondary market is intended, and give blocks a `FORCED_LIQUIDATION_HAIRCUTS` entry consistent with the chosen NAV bucket.

**Severity:** Medium — a real exit finally exists, but it is a fixed-fraction salvage that destroys NAV rather than a priced disposal. See [findings-and-fixes.md](findings-and-fixes.md) B-04, N-02.

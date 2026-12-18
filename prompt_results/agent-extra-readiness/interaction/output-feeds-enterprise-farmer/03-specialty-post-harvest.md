# Stage 3 — Specialty post-harvest: does one sellable `*-GRADED` lot get minted without duplicating the source?

**Contract (docs).** `lat.md/crop-operations.md#Specialty post-harvest and
protected cultivation`: `processHarvestLot` trims and upgrades grade within daily
capacity, mints a collision-checked `*-GRADED` id with a seven-day dated life,
refuses a zero-quantity raw lot, refuses an already graded/processed lot, and
"the shipped sale paths price from the grade table"; `gradedLotSaleGate` blocks
sale after expiry.

**Live caller chain.** `process_harvest_lot` tool
(`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`,
invoke at 114) → `src/farmbench/engine/postharvest.ts#processHarvestLot` (500-732)
→ ledger posting (676-694) and inventory fan-out (670-675).

**What works (source-verified).**

- Zero/negative raw quantity refused before mutation (516-518); already-worked
  lots refused with `ALREADY_GRADED` (522-535); crop-share reservations and line
  condition gated (536-552).
- Capacity and unit conversion preserve native units (553-593); trim loss and
  value premium are computed from the consumed mass (604-626).
- The graded id is collision-checked (630-638); the `*-GRADED` lot carries a
  positive `keptUnits`, dated shelf-life stamps and `sourceLotId` (643-661).
  The source is either fully removed (`rawLot = null`, 662-675) or reduced with
  pro-rated value — no zero-quantity residue and no duplicated source.
- `advancePostharvestNight` (739-794) ages graded lots once with a cash-neutral
  write-down; `disposeExpiredGradedLot` (798-871) removes an expired lot once.
  `gradedLotPriceCentsPerKg`/`gradedLotSaleGate`
  (`src/farmbench/engine/value-added-processing.ts:462-512`) provide the register
  price and the expiry/withdrawal gate used by `sell_direct`
  (`src/farmbench/tools/registry/market-channels.ts:851-869`).

**What is broken / missing for an agent.**

- **M2 (no herd stamp).** `GradedLotState` (postharvest.ts:168-174) and the mint
  (643-661) never copy the source lot's `origin.herdId`/`sourceHerdId`. Once the
  source is fully consumed, `gradedLotSaleGate`'s withdrawal branch
  (`value-added-processing.ts:495-510`) has `sourceHerdIds = []`, which for
  ordinary crop products has no species mapping
  (`src/farmbench/engine/food-safety.ts:87-88`) — the `WITHDRAWAL_ACTIVE` branch
  is inert. Observation (`observe.ts#observationLineage`, 3587) can show a source
  herd via `lotSourceHerdIds`, but the gate does not use that helper.
- **M2 (laundering into finished goods).** `processValueAddedBatch` refuses only
  `EXPIRED_PRODUCT` from `gradedLotSettlementBlock`
  (value-added-processing.ts:903-908), ignoring `WITHDRAWAL_ACTIVE`. Canning and
  freezing accept produce/potato/etc. aliases (93-105, 116-126), so a
  withdrawal-blocked graded lot can be processed into a `processed_*` output
  that inherits no withdrawal and sells clean.
- **H1 (sale-gate bypass).** `settle_specialty_contract`
  (`src/farmbench/tools/registry/markets-specialty.ts:807`) never calls the
  graded gate, so an expired or withdrawal-blocked graded lot can settle there.
- Minor: `gradedLotPriceCentsPerKg` is reported as `gradedRegisterPrice` in
  `sell_direct` data (market-channels.ts:852, 1347-1349) but settlement uses
  `settledLotPriceCents` against the channel quote with the booked value as a
  cap (1204-1222); the packhouse premium is a ceiling, not a payable floor. This
  is consistent with `lat.md/enterprise-economics.md#Chains and sale paths`
  ("payable is the lower of booked value and quote"), so not counted as a defect.

**Fix.** Stamp source herd identity on the graded lot and use
`lotSourceHerdIds` in `gradedLotSaleGate`; refuse any non-null
`gradedLotSettlementBlock` in `processValueAddedBatch`; add the graded gate to
`settle_specialty_contract` (H1). See findings M2 and H1 in
[findings-and-fixes.md](findings-and-fixes.md).

**Findings referenced:** H1 (High), M2 (Medium).

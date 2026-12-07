# Findings and fixes — beef cow-calf

Ranked Critical / High / Medium / Low. No Critical or High finding was established from
source in this audit.

## Resolved since prior audit

No prior `prompt_results/consequences/animals/01-beef-cow-calf/` report exists in this
workspace, so there is nothing to mark resolved or still-open. (Historical prior audits,
if any, were not present.)

## F-01 — Disposal compounding runs unconditionally despite an opt-in contract

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts:51`
  (`advanceDisposalCompounding`), `src/farmbench/engine/livestock-husbandry.ts:1675`,
  flag field `enableDisposalCompounding` at `src/farmbench/engine/livestock-husbandry.ts:54`
- **Why it matters:** `lat.md/livestock-systems.md:79` states compounding is gated by the
  `enableDisposalCompounding` run flag and that standard runs post nothing. The Night
  close calls `advanceDisposalCompounding` with no flag check, and a repo-wide search
  finds `enableDisposalCompounding` only as an input-type field with no reader. A
  standard run can therefore post a disposal fine and an enteric outbreak the design
  says is opt-in, and the documented "no silent charge when off" property does not hold.
- **Exact fix:** read the persisted flag in `lifecycle-night.ts` before calling
  `advanceDisposalCompounding`, e.g. `if (state.extendedSystems?.enableDisposalCompounding === true) return advanceDisposalCompounding(...)`, and publish
  `disposalCompoundingPreview` otherwise. Alternatively, if always-on is intended,
  delete the dead flag field and update `lat.md/livestock-systems.md:79`.
- **Positive regression:** run with flag unset and an undisposed carcass past the deadline
  → no `fines` ledger entry posts, preview still reports `wouldBeChargeCents > 0`.
- **Negative regression:** run with flag set and the same carcass → exactly one `fines`
  debit keyed by the death movement, and a Night re-run posts nothing further
  (single-writer set).

## F-02 — `allocateSequentialShares` is a stale alias in the design text

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts:548`
  (`export const allocateSequentialShares = allocateProportionalShares`)
- **Why it matters:** the prompt and older design text name `allocateSequentialShares`
  as the allocator. It is now a deprecated alias of `allocateProportionalShares`
  (`livestock-reserves.ts:513`), which shares scarce feed/water pro-rata rather than in
  id order. Anyone reasoning about "id-order preference" is reading stale behaviour.
- **Exact fix:** update references to `allocateProportionalShares`; keep the alias only
  for compatibility.
- **Positive regression:** two heads with different needs and a shortfall → both get the
  same coverage fraction (not id-ordered).
- **Negative regression:** a caller importing the old name still gets the same
  proportional result, never a sequential one.

## F-03 — Care penalty can stack on a pasture-fed herd with an empty reserve

- **Severity:** Low
- **Evidence class:** source-verified (needs runtime confirmation)
- **File/symbol:** `herdHasTickReserves` (`src/farmbench/engine/livestock-tick.ts:401-449`)
  used at `livestock-tick.ts:574-581`
- **Why it matters:** the "has tick reserves" check tests only `feedReserveKg` against
  catalog daily feed; it ignores pasture intake. A herd eating standing pasture but with
  an empty feed reserve is treated as reserve-missing, so the care-ledger penalty is
  applied on top of pasture-based sufficiency. That can double-penalize a correctly
  rotationally grazed herd.
- **Exact fix:** include `pastureFeedKgPerHead` (or the resolved `feedSufficiency`) in the
  reserve check, or gate `otherCarePenalty` on `feedSufficiency < 1` rather than reserve
  quantity.
- **Positive regression:** herd on adequate pasture with empty reserve and a stale feed
  stamp → no care penalty while `feedSufficiency == 1`.
- **Negative regression:** herd with neither pasture nor reserve → care penalty still
  applied.

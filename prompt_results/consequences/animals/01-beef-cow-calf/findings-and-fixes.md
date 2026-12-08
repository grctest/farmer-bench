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
- **Re-verified:** `finance/lifecycle-night.ts:51` still calls
  `advanceDisposalCompounding` unconditionally; the only `enableDisposalCompounding`
  occurrence is the module-augmented field at `livestock-husbandry.ts:54`, whose own
  comment (`:50-53`) now says it is legacy and "no longer read", and
  `advanceDisposalCompounding`'s docblock (`:1667-1669`) says "Compounding always runs."
  The code-vs-doc conflict is therefore acknowledged in source: either `lat.md` is stale
  or always-on is an unreviewed regression. (source-verified)
- **Exact fix:** read the persisted flag in `lifecycle-night.ts` before calling
  `advanceDisposalCompounding`, e.g. `if (state.extendedSystems?.enableDisposalCompounding === true) return advanceDisposalCompounding(...)`, and publish
  `disposalCompoundingPreview` otherwise. Alternatively, if always-on is intended,
  delete the dead flag field and update `lat.md/livestock-systems.md:79`.
- **Improved fix:** resolve the contract in one place rather than three reports: if
  always-on is intended, remove the field (`livestock-husbandry.ts:48-61`), fix
  `lat.md/livestock-systems.md:79` and `:85`, and keep the preview; if opt-in is
  intended, guard the call as above **and** fix NEW-01/NEW-02 in the same settlement.
  Collision: `02-feedlot-cattle` F-01 and `03-dairy-cow-and-milk` F-01 propose the same
  edit to the same shared file; applying them independently would triple-post the change
  (the ledger guard would not catch a behavioural flag, only duplicate settlement keys).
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
- **Re-verified:** `allocateSequentialShares = allocateProportionalShares` at
  `livestock-reserves.ts:548`, deprecated at `:546-547`; the live allocator call is
  `allocateProportionalShares` at `:679` (source-verified).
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
- **Re-verified:** `herdHasTickReserves` is module-private at `livestock-tick.ts:401-449`
  and checks only `feedReserveKg >= head * daily_feed_kg_per_head / 4` (`:407,415`) plus
  water supply (`:409-416`); it is the sole gate for `otherCarePenalty` at `:574-581`
  (source-verified). `herdSufficiency` does count pasture (`livestock-tick-helpers.ts:316-325`),
  so the reserve-only check is inconsistent with the sufficiency authority.
- **Exact fix:** include `pastureFeedKgPerHead` (or the resolved `feedSufficiency`) in the
  reserve check, or gate `otherCarePenalty` on `feedSufficiency < 1` rather than reserve
  quantity.
- **Positive regression:** herd on adequate pasture with empty reserve and a stale feed
  stamp → no care penalty while `feedSufficiency == 1`.
- **Negative regression:** herd with neither pasture nor reserve → care penalty still
  applied.

## New findings (enhancement pass)

## NEW-01 (Medium) - Disposal fine is truncated at available cash yet the death is marked settled

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-husbandry.ts:1704-1707`
  (`const fineCents = Math.min(Math.max(0, next.finance.cashCents), charge.fineCents)`),
  settlement-key write `:1766-1774`
- **Why it matters:** when cash is below the charge (including zero), the ledger posts only
  the clamped amount - or nothing - but every key is still added to
  `disposalCompoundedMovementIds` at `:1766`. The next Night's `keys.every(settled.has)`
  check at `:1702` then skips the herd forever, so the unpaid remainder is permanently
  forgiven, the `fines` account understates the penalty, and the neighbour complaint
  (`:1732-1736`) and enteric outbreak seed (`:1737-1764`) still fire. Other cash-capped
  sites accrue the remainder to a payable (`engine/finance.ts:150-151`,
  `engine/lease-engine.ts:1529-1560`); this one silently discards it.
- **Exact fix:** post the full charge as `fines` debit with `cash` credit for the paid part
  and `accounts_payable` credit for the remainder, and only mark the key settled once the
  full charge is recognised (or keep an outstanding-remainder map keyed like the existing
  set). Do not delete the key from the set when cash is short.
- **Positive regression:** cash 0 with a stale carcass → `fines` debit equals the full
  capped charge, cash stays 0, `accounts_payable` equals the charge; a second Night posts
  nothing more.
- **Negative regression:** cash ≥ charge → exactly one `fines` debit, no payable, key
  settled once; a Night re-run posts nothing.

## NEW-02 (Medium) - Multi-carcass compounding is priced from the newest death but settles every death

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `staleDisposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1575-1580`,
  `outstandingDeath = Math.max(...outstandingOrdinals)`), consumed by
  `advanceDisposalCompounding` (`:1683,1693-1703`)
- **Why it matters:** with two undisposed deaths at ordinals 10 and 100, at clock 110 the
  `daysLate` used for `disposalCompoundCharge` comes from the newer death (ordinal 100),
  yet the key list at `:1693-1701` contains both deaths and `:1766` settles both. The
  older carcass - ~90 days later into the geometric 1500 × 1.5^late curve - is charged at
  the newer carcass's much smaller lateness and can never be charged again. The same
  newest-only lateness is what `disposalCompoundingPreview` publishes (`:1613-1635`).
- **Exact fix:** derive `daysLate` per outstanding ordinal (each death has its own
  `daysSinceDeath` and deadline) and post one capped charge per death key, or at minimum
  price the whole set from the oldest outstanding death. Publish the per-death preview.
- **Positive regression:** deaths 90 days apart, both undisposed → the charge reflects the
  oldest death's lateness, each key settles once, total is capped at
  `DISPOSAL_COMPOUND_CAP_CENTS` per charge.
- **Negative regression:** a single death produces the same charge as today; a dispose
  task clearing the older carcass leaves only the newer one priced.

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| F-01 | Medium | Confirmed | Same shared fix as 02-feedlot and 03-dairy F-01; one owner |
| F-02 | Low | Confirmed | Deprecated alias still present at `livestock-reserves.ts:548` |
| F-03 | Low | Confirmed | Reserve-only check inconsistent with pasture-aware sufficiency |
| NEW-01 | Medium | New | Cash-clamped disposal fine permanently forgiven |
| NEW-02 | Medium | New | Newest-death lateness applied to all outstanding deaths |

Counts: confirmed 3 / corrected 0 / invalidated 0 / new 2. Runtime was not re-probed; every
claim above is source-verified or a design-text (committed-artifact) comparison.

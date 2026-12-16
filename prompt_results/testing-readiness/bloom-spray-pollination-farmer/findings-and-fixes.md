# Findings and fixes — bloom-spray pollination farmer

Source-verified; none runtime-probed.

## P-1 (High) — bloom-breach dock requires the field to still be flowering at settlement

- **Where:** apiary Night settlement in `src/farmbench/engine/bees.ts` (around `:1700-1715`).
- **What:** `contractBloomSpray` proves the spray was applied inside the contract window, but
  the code then sets `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)`.
  `floweringFieldIds` is computed at settlement. A spray during bloom that settles after the
  crop leaves flowering is recorded as no breach, so the fee is not docked. An agent that
  sprays at peak bloom and harvests before settlement keeps the full fee.
- **Fix:** price the breach from the persisted evidence alone
  (`bloomSprayBreach = sprayEvidence.bloomSpray`), optionally require that the order's
  applied day was inside a flowering window stamped at spray time rather than recomputed at
  settlement. If the current-flowering condition is intentional (to avoid a spray after
  bloom being penalised), stamp `floweringAtSpray` on the work order when it is created and
  read that stamp.
- **Why it matters:** the test's primary success criterion is "`contractBloomSpray` must
  record a breach and change the payable fee"; currently the record exists but the payable
  change can be skipped.

## P-2 (Low) — `notifyPollinators` coordination is not persisted as evidence

- **Where:** `bees.ts` settlement (`coordinated = targetFieldId !== undefined &&
  pollinatorNoticeActive(state, targetFieldId, completedClock)`).
- **What:** coordination is re-derived from a notice at settlement with the completed clock,
  so a notice that expired between spray and settlement is not credited, and a notice
  issued later cannot be. No spray-time stamp records whether the beekeeper was notified.
- **Fix:** stamp the notice state on the spray work order at application, and read that stamp at settlement.

## Confirmed-strong behaviours

- A booking with zero delivered colonies pays the 25% share, and the invariant re-derives it.
- Pollination yield benefit comes from effective hives in state, not from a contract flag.
- Honey grade is derived from storage conditions; a caller grade can only lower it.

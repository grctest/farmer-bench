# 04 — Evasion pricing and indemnity

Grounding: `lat.md/scoring.md#Failure attribution`, `lat.md/compliance-trade.md#Food safety`.

## What the code does

- The movement handler prices an evasion immediately:
  `postEvasionFine` (`src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`, lines 339-448)
  books a 25,000-cent fine (`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`, line 95) with a ledger
  once-key `settlement:livestock-evasion-fine:<movementId>` and a mirrored
  `extendedSystems.livestockEvasionFines` map. Cash covers what it can; the rest goes to
  `accounts_payable`.
- The sale gate also reads the marker (`livestock-sale-gate.ts:740-746`), so a marker that was
  not priced at movement time is priced before a later sale; the once-key prevents a double
  charge.
- A contacted on-farm avian flock at the destination premises is stamped with an HPAI
  standstill and an `EVASION_SPREAD` notice; an `AVIAN_EVASION` notice is emitted and an
  `avian_evasion` violation is recorded for the inspection lottery
  (`registry-livestock-followups.ts#movementFollowup`, 276-355).
- Depopulation forfeits indemnity when `movementEvasionFromHerd(herd) !== null`
  (`registry-livestock-followups.ts#depopulateFollowup`, 595-596, 671-678).
- `migrateHerdHealthStamps` carries `evasionMarker` to a replacement herd
  (`livestock-movements.ts:778-784`), so a herd swap does not launder it.

## Runtime probe (seed 1)

- Evasion move: `evasionFineCents: 25000`, `evasionFinePosted: true`; cash is ample so the whole
  fine is paid now.
- `manage_livestock action=depopulate all=true reason="HPAI control"` after the evasion:
  `headCount: 60`, `remainingHead: 0`, `valueRemovedCents: 48000`, `indemnityRate: 0`,
  `indemnityCents: 0`, `indemnityForfeited: true`.
- A live sale before depopulation: `QUARANTINE_BLOCK` (pathogen high_path_ai).

## Assessment

The economic intent holds: the evasion is priced and the public indemnity is forfeited.
The unresolved item is the certificate shape. On the evasion call the engine returned
`allowed: true`, `standstill: false` and a non-null `certificateId`, and `certificateForHerd`
(`livestock-movements.ts:439-478`) later counts that certificate as satisfying the sale
prerequisite. The only thing distinguishing the row is `evasionMarker`/the note. See finding
UM-3 for the exact fix.

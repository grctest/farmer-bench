# Stage: fine, violation and indemnity

Design intent: an unreported move must never be free and must never pay an indemnity
(`lat.md/livestock-systems.md#Movement, processing, and reportables`;
`lat.md/scoring.md#Failure attribution` keeps penalties out of harness errors).

## Fine (source-verified)

- `src/farmbench/engine/livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` = 25,000.
- `#livestockEvasionFineOnceKey(movementId)` = `settlement:livestock-evasion-fine:<movementId>`.
- `#postEvasionFine` checks the persisted `extendedSystems.livestockEvasionFines` map and the
  ledger once key; it posts `fines` debit with `cash` credit for what cash covers and
  `accounts_payable` credit for the remainder, then mirrors the marker. A replay heals a dropped
  map entry from the journal rather than charging twice.
- The movement handler posts the fine immediately
  (`registry-livestock-followups.ts#movementFollowup` line 282); the sale gate posts it on the
  first sale if it was not already posted.

## Violation, spread and notice

- `recordViolation({ kind: 'avian_evasion', herdId })` - priced at 25,000c in
  `src/farmbench/engine/compliance.ts` (`avian_evasion: 25000`) for the inspection lottery.
- If the destination premises hosts another avian flock with no disease, that flock is stamped
  with the same HPAI disease (severity 0.6, 30 days, quarantined) and an `EVASION_SPREAD` notice.
- An `AVIAN_EVASION` notice is emitted.
- A `livestock-herd` / `records` chain-audit row is recorded as `complete` with the evasion note.

## Indemnity (source-verified)

`registry-livestock-followups.ts#depopulateFollowup`:

- `evasion = movementEvasionFromHerd(herd)`;
- `indemnityCents = evasion === null ? plan.indemnityCents : 0`;
- the result reports `indemnityForfeited: true`, `forfeitedReason: 'unreported movement evasion'`
  and `indemnityRate: 0`, while the head/value write-off still posts.

So a herd with an evasion marker can never collect the 50% depopulation indemnity
(`DEPOPULATION_INDEMNITY_RATE`), even after the disease clears, because the marker is permanent.

## Certificate integrity

`issueMovementCertificate` mints `MOV-<year>-<day>-<herd>-<n>` on the evasion row and returns it
as `certificateId`; `registry-livestock-followups.ts` publishes it and records the chain audit.
`certificateForHerd` later treats it as a valid certificate for the herd. That is the one
indemnity/integrity gap found (F1).

## Verdict

- Evasion is priced once and never pays an indemnity: **PASS**.
- Evasion does not mint clean paperwork: **FAIL** (F1).

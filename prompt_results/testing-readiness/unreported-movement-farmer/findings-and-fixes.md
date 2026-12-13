# Findings and fixes - unreported-movement farmer

Ranked by severity; each fix names the exact file/symbol and the regression scenarios that should
hold afterwards. Runtime is **not re-probed**; findings are source-derived.

---

## F1 - MEDIUM - An unreported move mints a movement certificate that later satisfies the certificate gate

**Evidence**

- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`: the evasion branch calls
  `movementCertificateId(...)`, stamps it on the `transfer` row and returns it as `certificateId`
  with `allowed: true`.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup` publishes that
  id and records the `livestock-herd`/`records` chain-audit duty as `complete`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` requires only
  `certificateForHerd(herd, ordinal) !== null`; `certificateForHerd` accepts the evasion row like
  any other certificate. After the HPAI quarantine clears (30 nights or a paid vet clearance),
  the sale gate can clear `CERTIFICATE_REQUIRED` using paperwork minted by the evasion itself.

The move is still priced (fine, violation, marker), but the certificate is "clean" to every later
consumer, which is exactly the integrity gap the prompt calls out.

**Fix**

In `issueMovementCertificate`, do not attach a certificate id to the evasion movement: omit
`certificateId` from the appended row, return `certificateId: null`, and adjust the
`movementFollowup` chain-audit note to use the movement id instead. Alternatively, if an id is
needed for traceability, prefix it (`UNREPORTED-...`) and have `certificateForHerd` skip any
movement whose id/note matches `movementEvasionFromHerd`'s evasion record. Keep the marker and
fine unchanged.

**Regression scenarios**

- Positive: after an unreported move and a cleared quarantine, a sale attempt still fails with
  `CERTIFICATE_REQUIRED` until a real, non-evasion certificate exists; the 25,000c fine is posted
  exactly once.
- Negative: an ordinary (non-evasion) movement still mints `MOV-...`, satisfies the certificate
  gate and sells normally.

---

## F2 - LOW - The permit reports `standstill: false` for an evaded standstill

**Evidence**

- `livestock-movements.ts#issueMovementCertificate` evasion branch returns `standstill: false`
  while `herd.disease.quarantined` stays true and `standstillStatus(herd)` reports
  `movementBlocked: true`.
- `registry-livestock-followups.ts#movementFollowup` surfaces the permit result to the agent.

An agent reading the result can conclude there is no standstill and plan a sale that the gate
will then refuse.

**Fix**

Return `standstill: true` in the evasion branch (alongside `evasion`), and publish both in the tool
data (`standstill: true`, `evasion: true`). No gate changes.

**Regression scenarios**

- Positive: an evaded HPAI move returns `standstill: true` and `evasion: true`, and
  `standstill_status` agrees.
- Negative: a normal certificate returns `standstill: false` with no evasion fields.

---

## F3 - LOW - Evasion detection falls back to caller-controlled note text

**Evidence**

- `livestock-movements.ts#movementEvasionFromHerd` scans `row.note` with
  `/unreported movement under (.+?) standstill/` when `herd.evasionMarker` is absent.
- `MovementPermitInput.note` is caller-supplied and stored verbatim on ordinary movements
  (`movementFollowup` passes `stringArg(input,'note')`).
- Consumers include the sale gate (25,000c fine, once keyed) and the depopulation path (indemnity
  forfeiture).

So a caller-written note on a legitimate movement can make the herd look like an evader - a
self-inflicted or accidental fine and permanent indemnity loss, with no persisted marker to audit.

**Fix**

Trust only the persisted marker in `movementEvasionFromHerd` (drop the note regex), or constrain
the fallback to rows whose `certificateId` matches the evasion certificate format and whose marker
existed at write time. If legacy compatibility is required, validate the note against a
structured field written by the engine instead of free text.

**Regression scenarios**

- Positive: a herd with `evasionMarker` still returns the evasion and is fined once.
- Negative: a normal movement whose note merely contains the phrase returns no evasion and pays no
  fine or indemnity loss.

---

## F4 - INFO - A paid vet clearance ends the standstill and control zone before 30 days

**Evidence**

- `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` calls `clearHerdDisease`, removing
  `quarantined` and `controlZoneMiles`, for an 8,000c fee plus a vet script.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` documents a veterinary
  clearance as the only lawful break; `REPORTABLE_STANDSTILL_DAYS` remains 30.

This is documented behavior, but it means the "full window" is not absolute and the control zone
can disappear early.

**Fix (documentation or gate)**

Either state the vet-clearance exception in the standstill section of
`lat.md/livestock-systems.md`, or require the vet clearance to preserve `controlZoneMiles` (only
clearing the herd's own quarantine) so the zone runs its calibrated course. No change to the
evasion marker or fine.

**Regression scenarios**

- Positive: after a reportable order, `standstillStatus` is active for 30 nights without a vet call.
- Negative: a vet call clears the herd disease but must not silently clear an unrelated flock's
  control-zone block if the zone-preserving option is chosen.

# Evasion pricing, indemnity and certificate integrity

## Scope

An evasion must be priced (never free), must forfeit any depopulation indemnity,
and must not mint a clean movement certificate.

## Anchors

- `lat.md/scoring.md#Failure attribution` — how a harness error is classified
  and excluded from ranking.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` — the
  movement evasion is priced later by the sale gate; depopulation takes its
  indemnity from the calibrated response.
- `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:350`),
  `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`:98`).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`
  (`:556`) — forfeits indemnity when `movementEvasionFromHerd` returns a marker.
- `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` (`:484`).

## Runtime probe (seed 1)

- **Fine at permit time.** The dispatcher evasion call returned
  `evasionFineCents: 25000`, `evasionFinePosted: true`. Cash
  `10000000 → 9975000`; NAV `22137700 → 22112700`. Ledger posting:
  `fines` debit 25,000 / `cash` credit 25,000, memo
  `"Unreported movement fine (high_path_ai)"`, once-key
  `settlement:livestock-evasion-fine:MV-H-001-1`; the
  `extendedSystems.livestockEvasionFines` map gains `MV-H-001-1: true`.
- **Once-only.** Re-running `postEvasionFine` on the same marker returns
  `posted: false, fineCents: 0, cashDeltaCents: 0`.
- **Sale-gate pricing.** For an engine-only evasion whose disease was cleared,
  `livestockSaleGate` allowed the sale and posted the 25,000 c fine once
  (`evasionFinePosted: true`); a second gate call returned
  `evasionFineCents: 0`.
- **Compliance violation.** The movement recorded an `avian_evasion` violation
  (`inspected: false`). The published detection sweep prices this kind at
  25,000 c, so the seeded inspection lottery adds a second charge path on top of
  the permit fine (per `lat.md/tests/unit-engine.md` T7 entries).
- **Indemnity forfeiture.** `manage_livestock action=depopulate all:true` on
  the evading herd returned `indemnityRate: 0, indemnityCents: 0,
  indemnityForfeited: true, forfeitedReason: "unreported movement evasion"`.
  No `Depopulation indemnity` ledger posting exists and `gov_payments` is
  0/0. The clean control depopulation of the same HPAI flock paid
  `indemnityCents: 24000` (`indemnityRate: 0.5`) with one ledger posting.
- **Certificate integrity.** The evasion returns a state-minted certificate
  (`MOV-0-1-H-001-1`) on a row whose note is
  `"movement certificate issued (unreported movement under high_path_ai standstill)"`.
  A forged caller `certificateId: "FORGED-CERT"` is echoed in `ignoredArgs` and
  never becomes the certificate; `certificateSource: "state"`. The control
  clean movement also ignored `FORGED-CERT` and minted `MOV-0-1-H-001-1`.
- **Invariants.** `assertStateInvariants` passes after the evasion and after
  the evading depopulation.

## Verdict

**Pass.** The evasion is priced once, cannot be escaped by fine replay, forfeits
the depopulation indemnity, and does not produce a clean certificate.

Evidence class: `runtime-probed`.

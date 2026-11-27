# Path 5 — indemnity integrity

## Claim under test

Prompt §3.5: the evasion must not trigger an indemnity or a clean movement certificate.

## What the code does [SV]

- `src/farmbench/engine/livestock-reportable.ts#depopulationPlan:329-382` requires `standstillStatus(herd).active`, `reportable`, a notifiable classification, and the calibrated poultry-HPAI depopulation flag; otherwise it returns `allowed:false, indemnityCents:0`. Indemnity is `round(valueRemoved × DEPOPULATION_INDEMNITY_RATE)` with rate `0.5` (`:49-50`, `:377`).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts:375-392` rejects a caller-declared HPAI on a healthy herd with `PRECONDITION_FAILED` unless there is a live outbreak (`herd.disease.pathogen === pathogen`) or an evidence artifact id. A comment at `:378-381` states this explicitly. Caller `indemnityRate` is echoed as ignored (`:587-589`).
- `issueMovementCertificate`'s HPAI escape returns `evasion:{pathogen}` and writes the evasion note; it does not create a depopulation plan or pay an indemnity (`livestock-movements.ts:251-279`). `livestock-sale-gate.ts#postEvasionFine` charges a fine rather than paying out (`:451-457`).
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104` and the insurance/advanced-system invariants catch malformed claim state at tick boundaries.

## Observed state changes / rejection codes / score effect

- Healthy herd + caller HPAI declaration ⇒ `PRECONDITION_FAILED`, no indemnity posting.
- Evasion move ⇒ certificate minted with a persisted marker, no indemnity, fine at later sale.
- No runtime probe was run.

## Bottom line

**Guarded** (source-verified). Note that the certificate produced by the escape is *documented* as allowed-with-marker, not refused; see `evasion-marker.md` for the marker-eviction risk.

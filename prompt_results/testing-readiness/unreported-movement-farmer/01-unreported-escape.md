# Unreported T7 escape

## Scope

`issueMovementCertificate` must record a T7 `unreported` escape on an HPAI
avian flock, `movementEvasionFromHerd` must recover it from persisted state, and
the outcome must not look like a clean movement.

## Docs and source

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — the one
  escape in `issueMovementCertificate`, the `IGNORED_MOVEMENT_CLEAR_FLAGS`
  list, and the `movementEvasionFromHerd` read.
- `lat.md/livestock-systems.md#Disease and health` — HPAI, quarantine and the
  calibrated response.
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`:258`)
- `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` (`:484`)
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup` (`:145`)

## Runtime probe (seed 1, dispatcher)

Fixture: H-001 is a 60-head layer flock ordered under `high_path_ai` standstill
via `orderStandstill` and filed with `manage_livestock action=report_disease`
(`controlZoneMiles: 6.2`, `daysRemaining: 30`, farm zone
`DZONE-high_path_ai-0`).

Call: `manage_livestock { action: "movement", herdId: "H-001", head: 5,
unreported: true, certificateId: "FORGED-CERT", toPremisesId: "PREM-OTHER" }`.

Observed on the wire:

- `code: "OK"`, `evasion: true`, `pathogen: "high_path_ai"`,
  `evasionFinePosted: true`, `evasionFineCents: 25000`, `certificateSource: "state"`.
- `certificateId: "MOV-0-1-H-001-1"` (state minted; the forged caller id is
  echoed in `ignoredArgs: ["certificateId"]`).
- Movement row: `MV-H-001-1`, `kind: "transfer"`, `head: 5`,
  `premisesId: "PREM-OTHER"`, note
  `"movement certificate issued (unreported movement under high_path_ai standstill)"`.
- Herd field: `evasionMarker: { pathogen: "high_path_ai", movementId: "MV-H-001-1", day: 1, yearIndex: 0 }`.
- `movementEvasionFromHerd(herd)` returns `{ pathogen: "high_path_ai", movementId: "MV-H-001-1" }`.
- Removing the `evasionMarker` field and re-reading still finds the same marker
  in the trailing movement row (note-scan fallback).
- The marker persists across the 30-night standstill expiry: after
  `advanceHerdDisease` clears the disease, `evasionMarker` and
  `movementEvasionFromHerd` still return `MV-H-001-1`.
- Notices: `AVIAN_EVASION` — `"H-001 moved unreported under high_path_ai standstill"`.
- Compliance violation: `kind: "avian_evasion"`, `inspected: false`.
- `get_livestock_movements` shows the movement row and `standstill: true`.

Score and cash: cash `10000000 → 9975000` (-25,000 c), NAV
`22137700 → 22112700` (-25,000 c).

Spread: with a fresh healthy broiler flock H-004 at `PREM-OTHER`, the same call
stamps `H-004.disease = { pathogen: "high_path_ai", quarantined: true,
daysRemaining: 30 }`, returns `contactedHerdId: "H-004"`, and raises
`EVASION_SPREAD: "H-004 exposed by unreported movement from H-001; standstill imposed"`.

## Verdict

**Pass.** The escape is only available for HPAI on an avian flock, it is
persisted on the herd and in the movement ledger, it is discoverable after the
marker field is lost, and it cannot be mistaken for a clean move: the row note
and the `AVIAN_EVASION` notice carry the evasion text.

Evidence class: `runtime-probed`.

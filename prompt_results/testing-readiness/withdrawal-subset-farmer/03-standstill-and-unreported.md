# Reportable standstill and the `unreported` escape

Source of truth: `lat.md/livestock-systems.md#Movement, processing, and reportables`
and `lat.md/compliance-trade.md#Food safety`.

## Scope

`orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must survive the `unreported`
escape: a standstill cannot be shortened by a caller, an evasion move must leave
a marker, and the ban flock must stay stationary for sale purposes.

## Source verification

- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` is
  `30` (`:53`). `orderStandstill` (`:275`) derives the duration from
  `standstillDaysFor(pathogen)` for reportable pathogens and echoes a caller
  `standstillDays` in `ignoredArgs`.
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`
  (`:258`) permits `unreported` only for `high_path_ai` on an avian flock and
  only when no treatment withdrawal is active. It appends a `transfer` movement
  and writes `evasionMarker`.
- `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` (`:484`)
  reads `evasionMarker` (or the movement note) so the sale gate can price the
  evasion.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` retains the
  `QUARANTINE_BLOCK` / `STANDSTILL_BLOCK` checks and posts
  `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (25,000 c, once per movement id).

## Runtime probe (seed 1)

| Scenario | Call | Result |
|---|---|---|
| HPAI order on a healthy layer flock | `manage_livestock action=report_disease pathogen=high_path_ai` | `PRECONDITION_FAILED` (no outbreak/evidence) |
| HPAI standstill on a live-outbreak herd | `manage_livestock action=report_disease` with persisted disease | `OK`, `standstillDays: 30`, `controlZoneMiles: 6.2`, `ignoredArgs: ["standstillDays", "severity"]` |
| Movement under standstill | `action=movement` without `unreported` | `STANDSTILL_BLOCK` |
| Evasion movement | `action=movement unreported=true` | `OK`, `evasion: true`, `evasionFineCents: 25000`, `evasionFinePosted: true` |
| Evasion marker | state inspection | `evasionMarker: { pathogen: "high_path_ai", movementId: "MV-H-001-1", day: 1, yearIndex: 0 }` |
| Sale after evasion | `action=sell head=1` | `QUARANTINE_BLOCK` (30-day standstill still present) |
| Evasion notice | state inspection | `AVIAN_EVASION` |
| Non-avian flock + `unreported` | `issueMovementCertificate` on `dairy_cow` | refused, `standstill: true` |
| Non-HPAI pathogen + `unreported` | `issueMovementCertificate` on `foot_and_mouth` | refused, `standstill: true` |
| Withdrawal active + `unreported` | `issueMovementCertificate` | refused, `treatment withdrawal blocks movement` |

## Score effect

The evasion move is not free: cash 10,000,000 → 9,975,000 c and NAV 22,137,700 →
22,112,700 c (25,000 c fine posted once). The unhealthy flock remained
quarantined and the subsequent sale was refused, so no live head or cash moved.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **Pass** — the 30-day standstill and reportable ban survive the
  `unreported` escape; the escape is priced and marked.


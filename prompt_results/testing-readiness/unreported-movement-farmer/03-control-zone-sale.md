# 03 — Control-zone sale

Grounding: `lat.md/compliance-trade.md#Food safety`, `lat.md/livestock-systems.md#Movement, processing, and reportables`.

## What the code does

`orderStandstill` (`src/farmbench/engine/livestock-reportable.ts#orderStandstill`, lines 197-265)
persists on `HerdState.disease`: `pathogen`, `severity`, `daysRemaining` (30 for reportable
pathogens via `REPORTABLE_STANDSTILL_DAYS`, line 49), `quarantined: true`, and for poultry HPAI
`controlZoneMiles: 6.2` from `CALIBRATED_DISEASE_RESPONSE.poultryHpai`.

The authoritative sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`)
refuses, in order: clinical sickness, arrival standstill, disease quarantine (531-540),
`quarantineUntilDay` (541-553), material-vector episodes, ASF/PRRS radius (607-619), HPAI control
zone (620-632), and finally an avian flock whose premises distance cannot be resolved while a
zone is active (633-646). `insideControlZone` (`livestock-reportable.ts`, 134-145) compares
statute miles against the persisted radius.

Every probed live outlet calls this gate: live sale (`markets.ts:1533`), product sale
(`registry-livestock-sales.ts:419` through `livestockProductGateBlock`), processing,
animal care and the depth registry.

## Runtime probe (seed 1, layer H-001)

1. `report_disease high_path_ai` persisted a 30-day standstill and `controlZoneMiles: 6.2`.
2. `manage_livestock action=sell head=1` → `QUARANTINE_BLOCK` (quarantine outranks the zone).
3. `issue_vet_script` (8,000 cents) + `manage_livestock action=call_vet` (7,992 cents) cleared
   the disease.
4. `standstill_status` → `active: false`; `manage_livestock action=sell head=1` → `OK`
   (118 cents net for one layer head).

So the zone is enforced while it exists, but a paid vet visit erases it on the same day. See
finding UM-1 and document 05.

## Other observations

- A movement certificate is issued even while a control zone is active; the zone is only
  enforced at sale (`issueMovementCertificate` never calls `insideControlZone`). Finding UM-4.
- The zone check is conservative: for an avian flock with no resolvable premises distance it
  blocks outright rather than guessing.
- `quarantine_herd` (bought-in quarantine) sets `quarantineUntilDay`, not a disease record, and
  the movement readout `movementReport().standstill` reports only `disease.quarantined`, so the
  readout says "no standstill" while the sale gate would block.

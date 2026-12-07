# Stages 9–10: NAV/value/removal and alerts/observation

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 9 — NAV, value and removal

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| block value | `max(1, round(acres × establishmentCost × costFactor))` | `perennial-blocks.ts:251-264` |
| structure at establishment | `PERENNIAL-<fieldId>`, condition 100, resale = block value | `perennial-blocks.ts:401-408` |
| NAV structures bucket | sums `structureNavBasisCents` (full basis once stamped) | `src/farmbench/engine/scoring.ts:276-283,584-590` |
| NAV write-down | `structureWriteDownCents` enters `environmentalQuality.totalCents` | `scoring.ts:286-298,368-372`; total `700-722` |
| removal tool | `remove_perennial_block`, phase `M/A/E` | `registry/perennial-blocks.ts:434-457` |
| removal handler | `removeBlock` | `perennial-blocks.ts:1193-1272` |
| salvage | `structure?.resaleValueCents ?? 0` (no age term) | `perennial-blocks.ts:1207-1213` |
| ledger | debit `cash`, credit `equipment`, once | `perennial-blocks.ts:1236-1248` |
| structure removal | filters exactly `blockStructureId(fieldId)` | `perennial-blocks.ts:1255-1257` |
| history | bounded successor row with disease pressure | `perennial-blocks.ts:1225-1233` |
| generic wear | all structures lose 0.5 condition per 30 days | `src/farmbench/engine/finance/structure-wear-night.ts:15-32` |
| condition write | resale = basis × condition/100; stamps `fullResaleValueCents` | `src/farmbench/engine/machinery.ts:521-533` |

### Trace and result
Establishment posts the full establishment cost to the `equipment` account and creates a structure
at condition 100. `computeNav` sums the structures bucket at full basis, then a separate
`environmentalQuality` write-down brings net NAV to the worn resale value. Removal credits exactly
the worn `resaleValueCents` of the one structure and deletes it. **The documented salvage claim is
not age-based**; current tool descriptions say "no age adjustment"
(`registry/perennial-blocks.ts:442`), and no `salvage`/age text remains in `lat.md/crops.md`. The
documentation defect described in the prompt is therefore **not reproduced**.

### Finding CH-06 (Medium, the tracked caveat)
The block is treated as a generic structure: `structuresWearNight` erodes it 0.5 condition/month
(≈6%/year) with no orchard age curve, and its salvage is the worn resale. The equipment ledger keeps
the full establishment cost, so booked equity and realizable salvage diverge over the block's life.
NAV is only reconciled to resale through a second bucket, not by pricing the block at one basis.
This is the "full-basis NAV versus depreciated resale" caveat still open on this entity.

## Stage 10 — Alerts and observation

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| prune alert | `perennial:prune:<field>`, enabling `prune_perennial_block` | `perennial-blocks.ts:1425-1439` |
| thin alert | `perennial:thin:<field>`, enabling `thin_perennial_fruit` | `perennial-blocks.ts:1440-1454` |
| severity | prune `high` when late>30 else `medium`; thin `medium` when late>30 else `low` | `perennial-blocks.ts:1433,1448` |
| frost/disease alerts | `perennial:frost:*`, `perennial:disease:*` | `perennial-blocks.ts:1457-1493` |
| unharvested alert | `perennial:harvest:*` after thin end | `perennial-blocks.ts:1504-1515` |
| observation | `buildObservation` publishes `perennialBlock` age/load/stamps/enablingTool | `src/farmbench/engine/observe-alerts.ts:3033-3048` |
| alert wiring | `...perennialBlockAlerts(state)` and payback alerts | `src/farmbench/engine/observe-views.ts:3401-3402` |
| enabling-tool mapping | `perennial:*` → `get_perennial_status` | `observe-alerts.ts:3434` |

Trace: alerts are state-derived, carry the expected window, next open day/year and enabling tool, and
are surfaced through the observation view. Severity escalates after 30 late days as
documented (the prompt's "severity late > 30 days" is satisfied; prune and thin use different
bases by design). Gap CH-D above: `nextTool` can name harvest before the block is bearing.

**Stages 9–10 verdict: functional; NAV caveat CH-06 open.**

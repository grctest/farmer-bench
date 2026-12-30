# Stage 4 — Standstill and quarantine

Question: do a reportable-disease order and a bought-in quarantine block
movement and sales, is rejection non-destructive, does the Night clock release
the order, and is `unreported:true` a priced violation rather than a free bypass?

## Stage verdict

**Partially functional (source-verified)** — `report_disease` blocks both
movement and sales for 30 days, counts down nightly and is observable; but a
`quarantine_herd` quarantine and persisted control-zone geography block sales
while still allowing a movement certificate (MC-6), and the evasion fine posted
by the sale gate is lost on the `sell_product` outlet (MC-3). No runtime probe
was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `report_disease`, `reportable_disease`, `disease_order` route to `reportDiseaseFollowup`; `standstill_status`/`standstill`; separate `quarantine_herd` | `registry-livestock-followups.ts:1604-1608`; `livestock.ts:203-215` |
| Reachable | yes — `manage_livestock` requires a herd; HPAI is refused on a healthy herd without evidence | `registry-livestock-followups.ts:408-438` |
| Executed | yes — `orderStandstill` writes `herd.disease = {pathogen, severity, daysRemaining:30, quarantined:true}`; `recordDiseaseControlZone` mirrors the zone; `STANDSTILL_ORDER` notice | `livestock-reportable.ts:275-356`; `followups.ts:475-520` |
| Effective | partial — `issueMovementCertificate` blocks when `disease.quarantined`; `livestockSaleGate` blocks on quarantine and zone geometry; `quarantineUntilDay` and control-zone geography do **not** block the permit (MC-6) | `livestock-movements.ts:271`; `livestock-sale-gate.ts:564,620-700` |
| Observable & recoverable | partial — `standstillStatus` publishes active/pathogen/daysRemaining/reportable/movementBlocked; recovery is the Night decrement; the arrival clock is absent (MC-4) | `livestock-reportable.ts:359`; `livestock-disease.ts:244` |
| Settled & durable | yes — the disease record persists on the herd, the farm-level zone ages each Night and drops at 0; `orderStandstill` cannot be shortened by caller flags | `livestock-reportable.ts:205-228`; `livestock.ts:812` |
| Repeatable | yes — a new order resets `daysRemaining`; a quiet farm continues to decrement | `livestock-disease.ts:244-302` |

## Traces

### `manage_livestock action=report_disease|reportable_disease|disease_order` (`M/A/E`)

| Field | Value |
|---|---|
| Handler | `reportDiseaseFollowup` (`registry-livestock-followups.ts:402`) |
| Accepted args | `pathogen`/`disease`; `standstillDays` (ignored for reportable pathogens); `severity` (ignored for reportable/HPAI); `evidenceArtifactId` for HPAI |
| Engine mutation | `orderStandstill` sets `disease.quarantined=true`, `daysRemaining = REPORTABLE_STANDSTILL_DAYS (30)` (ASF/PRRS use calibrated trace-back days), HPAI poultry adds `controlZoneMiles`, ASF/PRRS add `standstillRadiusMiles` |
| Side effects | `recordDiseaseControlZone` persists a farm-level zone aged by `advanceDiseaseControlZonesNight`; a `STANDSTILL_ORDER` notice; `recordChainAudit` attempt (missing — MC-2) |
| Rejections | unknown/non-reportable pathogen → `VALIDATION_ERROR` (state unchanged); HPAI without persisted record/approved evidence → `PRECONDITION_FAILED` |
| Evidence class | source-verified |

### Night disease clock

| Field | Value |
|---|---|
| Owner | `advanceHerdDisease` (`livestock-disease.ts:220`) called from the live herd tick |
| Behaviour | decrements `daysRemaining` by 1 each Night; at ≤0 removes `disease` entirely; prevalence decays separately |
| Zone clock | `advanceDiseaseControlZonesNight` decrements and drops expired zones (`livestock-reportable.ts:205`) |
| Evidence class | source-verified |

### `unreported:true` guarded violation path

| Field | Value |
|---|---|
| Admissibility | only when `pathogen === 'high_path_ai'` and species is `layer` or `broiler`; any other standstill still refuses (`livestock-movements.ts:300-320`) |
| Marker | persists `evasionMarker` (and an `unreported movement under … standstill` note) |
| Price | `postEvasionFine` posts `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000` once per movement id; `movementFollowup` also records a violation and can expose a contacted flock |
| Sale-side gate | `movementEvasionFromHerd` feeds the sale gate, which posts the fine on success |
| Defect | on the `sell_product` outlet the gate's returned state is discarded, so the fine is never persisted (MC-3) |
| Evidence class | source-verified |

### `quarantine_herd` (`M/A/E`)

| Field | Value |
|---|---|
| Handler | `quarantineHerd` (`registry-livestock-sales.ts:1819`) |
| State | sets `herd.quarantineUntilDay` (clamped to the published cap; never shortened) |
| Sale gate | `livestockSaleGate` publishes `QUARANTINE_BLOCK` (with `daysRemaining`) |
| Gap | `issueMovementCertificate` never reads `quarantineUntilDay`, so a movement certificate is still issued during this quarantine (MC-6); `standstillStatus` also omits it (MC-4) |
| Evidence class | source-verified |

## Notes

- A caller cannot shorten a calibrated standstill: `standstillDays` is echoed in
  `ignoredArgs` for reportable pathogens and never applied.
- HPAI is guarded against fabrication on a healthy herd, but non-HPAI reportable
  pathogens are not; this is a disease-response concern outside this persona's
  scope except where it changes a movement decision.
- The movement permit also ignores the persisted control-zone / standstill-radius
  geography that the sale gate enforces (MC-6).


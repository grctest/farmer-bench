# Sediment

## Scope

`waterwaySedimentLossKgHa`; are erosion losses settled with real consequences?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-sediment-settlement.seed5.ts`, day 211)

## Source chain

- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` (line 774):
  `round(clamp(rain * slope * 2 * exposure, 0, 5000))` where
  `exposure = 1 - min(1, waterwayFraction) * condition`. A sound waterway holds soil.
- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField` (line 799):
  routes the grassed-waterway conveyance share (`waterwayShared * 8 * condition`,
  clamped 0..1) into the loss, multiplying by `(1 - 0.25 * conveyance)`.
- Settlement in the live Agronomy tick (`src/farmbench/engine/agronomy.ts:1548-1575`):
  - `waterwaySedimentKgHa` is computed only for `managedField && drainage?.tileInstalled`;
  - on the night phase, `nightlySoilLossKgHa = erosionRateKgHa / 365 + waterwaySedimentKgHa`;
  - `lossFraction = min(0.002, nightlySoilLossKgHa / 100_000)`;
  - `applyErosionSoilDebit(soil, nightlySoilLossKgHa, 2, lossFraction)` (soil.ts:1487)
    debits organic matter, nitrate, P and K; the debit is applied to `field.soil` and the
    daily amount is added to `cropStand.soilLostKgHa` (agronomy.ts:2022-2026).
- `runoffForField` (`src/farmbench/engine/soil.ts:1394`) is the managed-field P/K runoff
  seam used by the same settlement path.
- `erosionLossKgHaPerYear` (soil.ts:1246) sets the persisted annual erosion rate that
  drives the `erosionRate/365` term.
- NAV also prices soil fertility (`soilQualityCents`, scoring.ts:606-652), so a soil debit
  is a real NAV effect, not just a readout.
- Agent-facing read: `get_drainage_risk.sedimentLossKgHa` (pure `waterwaySedimentLossForField`)
  and `get_erosion_status`; `get_field_status` exposes `erosionLossKgHa` and
  `soilLostKgHa`.

## Runtime (seed 5, day 211, 44.7 mm rain, managed field with 1,200 kg/ha residue)

Comparing waterway condition 1 (sound) vs 0.7 (blown) over one night tick:

| Pool | sound before → after | blown before → after |
|---|---|---|
| nitrogen kg/ha | 95 → 96.5034 | 95 → 96.4990 |
| phosphorus kg/ha | 38 → 37.8166 | 38 → 37.8135 |
| potassium kg/ha | 200 → 199.1721 | 200 → 199.1558 |
| organic matter % | 4.2 → 4.19572 | 4.2 → 4.19546 |

`erosionLossKgHaAnnual = 1595.8 kg/ha/yr` in both arms.
Pure debit at 100 kg/ha sediment: nitrate 55 → 54.89, P 30 → 29.94, K 150 → 149.7,
organic matter 4 → 3.994 (losses N 0.11, P 0.06, K 0.3).

`get_drainage_risk.sedimentLossKgHa` during the storm nights ranged 8.95–96.9 kg/ha
(e.g. 96.9 on day 65, 40.8 on day 156, 8.95 on day 211 for the blown state).

## What works

- Erosion loss is genuinely settled into soil state and (via soil quality) NAV; it is not
  notice-only.
- The waterway condition degraded by a blowout increases the waterway sediment term (the
  storm-loss curve uses `waterwayCondition`), so a storm blowout has a secondary erosion
  consequence.
- `get_erosion_status` and `get_drainage_risk` publish the sediment figures; alerts fire
  when `erosionLossKgHa > 0` (`observe-alerts.ts:1482`).

## What is broken or missing

- **Per-event waterway sediment is tiny.** The day-211 waterway difference between a
  sound and blown waterway is ~0.0045 kg N/ha, ~0.0031 kg P/ha, ~0.016 kg K/ha and
  ~0.00026 OM% for a 44.7 mm storm — almost invisible next to the ~4.37 kg/ha/day
  annual erosion term. The settlement is real but the storm/watershed consequence is
  economically negligible in one event.
- **Sediment only settles on a `managed` field and only when tile is installed**
  (`agronomy.ts:1549`). A bare uninstalled field never loses soil; an installed tile
  suddenly turns on waterway sediment for the same field. That is an artificial switch
  rather than a physical dependency (an untitled field can still have a waterway).
- **`get_drainage_risk.sedimentLossKgHa` is a live recompute with the current day's
  regional weather**, not the settled amount; it will disagree with the soil debit from
  last night. A settled/observed field-level `lastSedimentKgHa` readout is missing.

## How to fix

- Decouple waterway sediment from `tileInstalled` (keep `managedField`), and/or raise the
  storm-sediment coefficient and settle it as a per-storm debit so a storm visibly costs
  topsoil.
- Persist and publish the settled `nightlySoilLossKgHa` (and its split) on the field
  observation (`observe-views.ts` field block) so the agent sees what was actually debited.
- Add a regression test that a blowout changes the sediment/soil debit versus a sound
  waterway in the same seeded weather event.

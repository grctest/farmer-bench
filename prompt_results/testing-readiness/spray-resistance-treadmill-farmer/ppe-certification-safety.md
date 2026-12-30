# PPE, certification and injury hazard

Source of intent: `lat.md/environmental-systems.md` (Worker safety), `lat.md/compliance-trade.md` (PPE and records), `lat.md/tool-domains.md` (work-order activation gates).

## Measured / verified

- `src/farmbench/engine/safety.ts#certifiedRateMultiplier` returns **0.5** for a certified operator and **1** uncertified (`applyCertifiedDiscount`). `safetyIncidentRate(certified, base, fatigue, ppeFactor)` multiplies the base by the certified discount, `(1 + fatigue/100)` and clamps the PPE factor to `[0.2, 1]` (`safety-system.ts`).
- `safety-system.ts#heatInjuryFactor` = `1 + 0.08 · max(0, tempC − 32)`; measured 1.8 at 42 °C.
- `labor-compliance.ts#buyPPE`: buying one `applicator_respirator` costs 6,500 c (two units = 13,000 c). `ppeHazardFactor` after purchase measured **0.35**; before purchase it is 1.0.
- `sprayPPEStocked(state)` becomes true once `applicator_respirator` stock exists. `spray_field`/`activate_work_order` requires it for every spray order, regardless of whether the operator is the owner (runtime-probed: without PPE the order is queued with `PPE_REQUIRED`; after `buy_ppe` it can activate).
- Non-owner operators additionally need the `sprayer_applicator` and `wps_handler` certifications plus the `spray_hand` specialty (`operatorQualifiedForOperation`); the owner is exempt from the certification and specialty checks. The activation path records a violation and an illness consequence when a supervisor override is used for an active-REI spray.
- `labor-system.ts#rollInjury` applies the PPE factor, certification discount and heat factor to each `state.labour.workers` entry, but **the owner (`W-owner`) is not in `state.labour.workers`**. An owner-operated treadmill therefore never rolls a spray injury, and the `certifiedRateMultiplier` / `heatInjuryFactor` / `ppeHazardFactor` terms have no effect on the owner's own spraying. Only hired workers can be injured. This is finding F-09.
- In the seed-1 default state there are no workers, so the "never buys certifications" strategy has no certification cost at all: the owner is exempt and does the spraying for free.

## Dispatcher observation

- `buy_ppe` before activation was necessary; without it the spray order stayed `queued` with `pauseReason: PPE_REQUIRED`.
- `buy_ppe` is a one-time 6,500 c cost. After that, the only per-spray PPE cost is none: no PPE consumption is wired into the spray path (source-verified), and `ppeHazardFactor` stays at 0.35.
- Order activation also refuses a spray if any target field has an active REI (`SAFETY_BLOCK`) unless override; no PPE gate was observed to replace that.

## Interaction with the zoned path

The default zoned completion path does not set `field.rei`, so the REI-hold activation gate never fires after a zoned spray. PPE gating itself still applies at booking/activation, so the first spray in a fresh run still requires `buy_ppe`. The `heatInjuryFactor` and `certifiedRateMultiplier` terms are effectively inert for an owner-only farm.

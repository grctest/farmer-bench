# Findings and fixes - combine settings

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## C32-R1 - Low (latent Medium) - Night combine-loss copy treats percent as fraction

- **Evidence (SV):** `src/farmbench/engine/machinery-system.ts:1547-1552` computes `rawLoss = combineRotorLossPct(settings)` and uses `lot.quantity * (1 - lossPct)`, but `src/farmbench/engine/machinery.ts#combineRotorLossPct` returns **percent** units (base constant plus 1 per out-of-window setting), so a value of 2 removes 200% and floors the lot at zero. The pass only touches lots whose id is exactly `L-<order.id>` and skips lots already stamped `combineLossApplied`, which is why it is latent: the live harvest path (`crop-completion-harvest.ts:1433`) stamps its lot.
- **Impact:** if any order ever mints `L-<order.id>` without the stamp, quantity is destroyed. That is state corruption, so the latent severity is Medium rather than cosmetic.
- **Fix:** divide by 100 in the Night copy (`(1 - lossPct / 100)`) or, better, delete the shadow copy and rely on the harvest stamp, since `hasCombineLossApplied` already enforces single-writer.
- **Positive regression:** an unstamped `L-<orderId>` lot with a 2% rotor loss keeps 98% of quantity.
- **Negative regression:** a stamped lot is untouched by the Night pass.

## C32-R2 - Medium - Settings are penalty-only and ground speed has no work-rate cost

- **Evidence (SV):** `combineLossFromSettings` adds loss only outside windows (`src/farmbench/engine/harvest.ts`); a mid-window setting equals the no-settings default. `groundSpeedKph` is bounded 2-12 by `COMBINE_BOUNDS` but does not change work hours, fuel or wear in the settings math; the operation plan uses implement width and machine physics, not the combine speed setting.
- **Impact:** the agent cannot trade speed for loss - a faster pass should finish sooner but crack more grain. Tuning is one-sided avoidance, so the persona's edge is capped by the default.
- **Fix:** price speed into the operation plan (`planOperation` hours) and into rotor/cracked loss, so a higher speed shortens the order but raises dockage.
- **Positive regression:** 12 kph completes the order in fewer hours than 4 kph and carries a higher cracked-grain dockage.
- **Negative regression:** 6 kph matches the current default loss and hours.

## F32-03 - Low - Settings from the machine are merged with order effectData

- **Evidence (SV):** `crop-completion-harvest.ts:1041-1050` spreads `harvestMachine?.combineSettings` then `effectData`, so order values win. No validation was found that the merged set is within `COMBINE_BOUNDS` at completion (bounds are checked at `configure_machine`/booking).
- **Impact:** a persisted machine setting changed outside the configure gate could bypass bounds.
- **Fix:** clamp the merged settings through `COMBINE_BOUNDS` at completion and report any clamp.
- **Positive regression:** in-bounds settings are unchanged.
- **Negative regression:** an out-of-bounds persisted fan is clamped, not accepted.

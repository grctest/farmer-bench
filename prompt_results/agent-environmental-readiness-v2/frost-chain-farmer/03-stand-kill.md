# Stage 3 - Stand kill

Question: does a frost event kill tender stands through a real factor that mutates the stand, not just a notice?

## Path

`crop-kill-gates.ts#evaluateCropKillGates` (shared by whole-field agronomy and zone stands):

- `frostKillGate` calls `timing-curves.ts#frostKillFactor(minTemp + protectedBuffer, hardiness, winterWheat)`.
- `frostKillFactor` returns 1 at or above hardiness, else `max(0, 1 - gap/slope)` with slope 12 for hardened winter wheat and 2.2 otherwise.
- `gradedFrostFactor` is the clamp; if it reaches 0 and no live guard is present, `killCause = 'frost'`.
- The caller sets the stand to `failed` with `deathCause: 'frost'`, `dailyQuality: 0` and cumulative quality capped at 0.02.

## What works

- The kill is a real state mutation, not a notice: the stand fails and settles near zero.
- The guarded-night exception is explicit (`guardedLastNight && frostSurvivalFactor > 0`).
- The same gate serves whole-field and zoned stands, and the protected-structure buffer is passed (`frostBufferC(field) + FROST_GUARD_BUFFER_C` when guarded).

## Problem - two hardiness tables (FC-04)

`crop-kill-gates.ts#hardinessThresholdC` (the kill authority) uses:

- -5 C for winter_wheat, oats, barley, canola;
- -8 C for alfalfa, cover_mix;
- 0 C for everything else.

`water-rights.ts#FROST_CROP_HARDINESS_C` (the planting/harvest/protection authority) uses +2 C for pumpkin, dry bean, potato, early corn, sugar beet and flowers; -5 for oats/barley; -2 for orchard blocks; -1 for strawberry.

So a pumpkin stand can survive to roughly -2.2 C in the kill path while it is gated at +2 C at planting, and canola/alfalfa are treated as hardy in the kill path but absent from the tender list. The prompt note that C-05 was only partly resolved is confirmed: the shared table exists and is exported, but the kill path still has its own switch.

## Other notes

- Mature stands are exempt from all kill gates, including frost.
- The graded ramp (2.2 C slope for non-hardened tissue) means a frost just below hardiness only trims quality, and the stand dies only once the threshold is ~2.2 C below hardiness.

## Stage verdict

Real kill factor: yes. Consistent with the rest of the frost chain: no.

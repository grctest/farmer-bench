# Stage 5 - Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Overnight cold-soak is a real consequence.** `applyMachineColdExposure` (`src/farmbench/engine/machinery-system.ts:2606-2705`) runs at Night, resolves the day's temperature, and for every machine in the fuel regime (or winter-exposure eligible) that is not protected:
  - computes `risk` from winter diesel or the 25% summer band, or the water-freeze band for tankless machines;
  - computes `machineColdExposureLossPct(temperature, risk)` - temperature-severity scaled (`src/farmbench/engine/machinery.ts:1678-1700`);
  - attenuates by `max(0.1, 1/(1 + exposureCount*0.25))` where `exposureCount` is the same-year count (`machinery-system.ts:2658-2672`);
  - writes condition through `withRecomputedResale`, stamps `coldStartRiskPct`, `lastColdExposureYearIndex/Day` and `coldExposureCount`;
  - emits one `MACHINE_COLD_EXPOSURE` notice per exposed machine per day.
- **Cold also raises breakdown probability** when the machine is worked (`+0.25`, capped at 0.6; see the cold-start audit stage 4).
- **The comparator is published as advisory** with `settlementInput: false` (`src/farmbench/engine/observe.ts:3136-3166` per the prior audit; machinery.ts `machineColdExposureComparator`).

## What is broken or missing

1. **The attenuation is sublinear and undocumented.** After six nights each night costs about 40% of the first; the 0.1 floor is reached around 36 exposures (`machinery-system.ts:2666-2670`). A machine left out all winter loses far less than the linear sum, and no published constant or test explains the curve (EWL-06).
2. **The count resets each year** (`lastColdExposureYearIndex === yearIndex ? count : 0`, `:2667-2669`), so a multi-year exposure starts fresh each winter.
3. **One exposure per machine per day**, keyed on the last exposure day (`:2645-2652`), so a machine exposed in the morning and evening is charged once - reasonable, but it means the four-phase clock has no further effect.
4. **No maintenance interaction.** A machine left exposed is not more likely to need service or to freeze its fuel tank; the loss is purely condition.
5. **The notice tells laid-up machines to lay up** (EWL-04) and does not distinguish no-shed from lost-cover from never-stored.

## Fixes

- Publish the attenuation rule as a named constant with a test, or replace it with an explicit per-year cap.
- Distinguish the exposure reason (never stored, no shed, cover lost, out of service) in the notice and attach the enabling tool.
- Feed cold exposure into service-due/breakdown state (e.g. a frozen-fuel flag) rather than condition alone.

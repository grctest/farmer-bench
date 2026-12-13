# Stage 7 - Profit

**Contract:** does a fixed-seed 365-day year make work windows consequential, so ignoring them costs
yield or safety, or are they cosmetic?

**Result:** the gate is mechanically consequential - it can delay harvest and spray, and a long
closure cancels paused orders with sunk cost - but the committed evidence for this lens is a
synthetic yield patch, so no profit claim is supported. No runtime probe was run.

## Source chain

- Fixed-seed year: `farmbench run --driver scripted_farm_year --seed 1` (`README.md:61-63`); the
  published scripted-year reference is unprofitable on seeds 1-3 (`README.md:3`,
  `docs/reference/scripted-year-baseline.json`).
- Delay costs that a closed window can create:
  - harvest moisture and grade (`src/farmbench/engine/crop-completion-harvest.ts` moisture bands and
    `harvestGradeForCrop` at `:1330-1345`), canola shatter by wet nights (`:1125`), dry-bean pod
    shatter past Oct 20, bird exposure on sunflower (`:1145-1150`);
  - fungicide timing window (`src/farmbench/engine/observe-alerts.ts:1306-1328`,
    `crop-completion-harvest.ts:936-1060`);
  - paused-order cancellation with sunk cost at 21 days
    (`src/farmbench/engine/scheduler/carry-over.ts:96`, `:682-695`).
- There is no safety settlement for smoke or lightning: the gate is the whole protection (see
  `03-smoke-gating.md` and `04-lightning-gating.md`), so an agent cannot trade safety for work.
- Reference lens: `cropLens('smoke-lightning-work-window-farmer', 'growing crops yield', 160, 70,
  ['open-window', 'window-lost'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:872-878`),
  implemented by `cropTransform` (`:312-321`) and `pairedCropStand` (`:283-310`).

## What works

- The window is a hard gate, so ignoring it is impossible through the public tools; the economic cost is delay, and delay is priced by the harvest and spray systems above.
- The 21-day pause cap converts a long closure into a real booked loss, so the window is not free.
- The restart delay and resume plan let an agent restart immediately after a lightning window without manual re-creation.

## What is broken or missing

1. **P18-M4 - the work-window lens is a synthetic yield patch.** The lens only changes the first field's stand yield from 70 to 160 bu; it never varies the smoke or lightning flags, the window verdict, the order schedule or any crew decision. It is not marked `proxy: true`. The committed artifact shows the same `carefulHash` (`3e9509...`) as every other crop-yield lens and `deltaCents: 1440000`, so it is evidence of a yield patch, not of a work-window effect.
2. **No neglect-vs-respect comparison.** No committed run pairs "work during windows" (impossible) with "reschedule" or measures the cost of a closure on a fixed seed.
3. **The reference year is unprofitable overall**, so a window-specific profit delta cannot be read from it even if the run were exercised.
4. **Safety cost is absent**: smoke and lightning never produce a worker injury or cash penalty beyond delay, so the "safety" half of the profit question is answered by a gate, not by settlement.

## Fix

- Mark the lens `proxy: true` and rename the seam, or replace it with a paired schedule lens: same seed and state, one arm reschedules blocked orders and one arm leaves them paused until cancellation, measuring yield, grade and sunk cost.
- If safety is meant to be priced, add a bounded incident path for working through a window via a tool that bypasses the gate (none exists today), or document that the window is a pure hard gate.

## Regression scenarios

- **Positive:** the paired schedule lens shows a non-zero NAV delta attributable to the window (a cancelled order's sunk cost or a delayed-harvest grade loss), and the delta disappears when the window is always open.
- **Negative:** with identical windows both arms hash identically; a clean, trafficable day leaves the reference hashes unchanged.

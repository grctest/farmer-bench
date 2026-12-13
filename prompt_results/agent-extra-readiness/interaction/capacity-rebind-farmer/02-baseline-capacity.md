# Stage 2 - Baseline capacity: does `capacityResourcesForState` derive from live state?

## Design intent

`lat.md/scheduler.md#Capacity`: `capacityResourcesForState` derives crew as
`1 + employed hands`, machines from the delivered serviceable fleet, and trucks
from serviceable grain trucks; `DEFAULT_CAPACITY_RESOURCES` (crew 2, machines 1,
trucks 1) is a floor/fallback, never a phantom slot.

## What the code does

`capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:362-425`):

- crew: `1 + employed` (`:411`), where employed = workers with `employed` true
  (`:367-370`); `base.crew` is ignored.
- onboarding: `effectiveWorkerCrew` sums `1 / onboardingHoursFactorForWorker`
  per hand (`:371-377`) and combines with the instruction-clarity factor into
  `effectiveCrewHoursFactor` (`:378-390`) - this scales hours, not slot count.
- machines: serviceable fleet count minus grounded (`:391-399`, `:411-414`),
  where serviceable excludes yard-only specialists, zero condition,
  out-of-service, laid-up and undelivered machines (`:391-398`). `base.machines`
  is used only when the farm owns no machine at all (`:411-413`).
- trucks: serviceable truck fleet (`:400-402`, `:416`); `base.trucks` is never
  used.
- night lights, fatigue multiplier, slip risk and sleep debt from state
  (`:417-424`).

Live callers include the scheduler tick (`scheduler/index.ts:2219-2223`), the
dispatch loop (`:700-704`), the dispatcher tool context
(`runner/dispatcher.ts:1460-1462`), observation/capacity views
(`observe-views.ts:1663`, `:4667`), herd work (`engine/herd-work.ts:210`),
animal care (`tools/registry/animal-care.ts:174`, `:471`), the capacity tool
(`tools/registry/scheduler.ts:199`), work-order activation/zones
(`tools/registry-work-order-activation.ts:152`,
`tools/registry-work-order-zones.ts:274`) and work-order booking
(`tools/registry-work-orders.ts:2550`).

## What works

Derivation is live and state-based at every call site; there is no cached
capacity snapshot in the dispatch path. Hiring a worker or buying a machine
changes the arrays this function reads, so the next call sees it (subject to
delivery, stage 5).

## What is broken or missing

- The `base` parameter is nearly inert (F3): crew and trucks are always
  overridden, machines only fall back when the fleet is empty. The session
  snapshot passed as `base` looks like it could freeze capacity but cannot.
- The machine fallback is asymmetric (F4/F6): a farm with zero machines reports
  `base.machines` (1) machine hours, a phantom slot, while crew/trucks never get
  a fallback. The docs call the defaults a floor, which is not what the code does.

## How to fix

Drop `base` from the signature (or keep it only for the zero-fleet fallback and
document it), and make the zero-fleet machine count 0 so the reported capacity
matches bindable resources.

## Runtime status

Not re-probed.

# Stage 2: Resource derivation

Does `capacityResourcesForState` reflect the live state's real slots?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Exported; used widely |
| Reachable | Yes | Scheduler, dispatcher, tools |
| Executed | Yes | Called per tick and per activation |
| Effective | Yes | Slots follow payroll/fleet |
| Observable | Yes | Capacity view |
| Settled | Yes | Derived each use |
| Repeatable | Yes | Pure |

## Trace

- Implementation: `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts:326-389`).
  - Crew = `1 + employed` (`capacity.ts:372`).
  - Machines = serviceable delivered fleet minus grounded, or `base` only when the farm owns no
    machines (`capacity.ts:355-377`).
  - Trucks = serviceable trucks only (`capacity.ts:364-381`).
  - Fatigue/slip/sleep-debt from wellbeing (`capacity.ts:382-387`).
- Live callers: dispatcher `createSession` (`dispatcher.ts:395-398`, `1440`), scheduler
  (`scheduler/index.ts:684,2089`), activation (`registry-work-order-activation.ts:154,1029`),
  herd-work (`engine/herd-work.ts:210`), animal-care (`registry/animal-care.ts:174`), observe
  views (`observe-views.ts:3633`).
- Source symbol: `capacityResourcesForState` (`capacity.ts:326`).
- Evidence class: source-verified.

## Verdict

Functional with one caveat. No caller was found treating `DEFAULT_CAPACITY_RESOURCES` as a
phantom floor for crew or trucks, but the machine branch does apply `base.machines` (1) to a
real state whose fleet is empty (`capacity.ts:374-377`), contradicting
`lat.md/scheduler.md#Capacity`'s "never a phantom slot"; see NEW-01 in
[findings-and-fixes.md](findings-and-fixes.md). The slot is not bindable (activation requires an
owned machine), so this is a misleading readout rather than a minted slot.

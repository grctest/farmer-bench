# Step 4: recovery

Docs: `lat.md/community-welfare.md`, `lat.md/invariants.md`. Source:
`src/farmbench/engine/labor-system.ts`,
`src/farmbench/engine/labor.ts`.

## Trace

- In the Night labor pass, an existing illness has its
  `daysRemaining` decremented and is removed at zero
  (`labor-system.ts:735-741`); the same pass handles injury and time off.
- Once removed, `workerAvailable` (`labor.ts:465-476`) returns true again
  (subject to fatigue, injury, time off and hours).
- No illness clearing happens outside Night, so the absence cannot expire
  early by calling a tool.
- `rest_worker` books time off (`timeOffDays`) rather than curing illness;
  there is no direct cure tool.

## Evidence

The Night pass is the only recovery authority and it is clock-driven.
Classification: **guarded**. The absence cannot be ended early, and the hand
returns automatically after the seeded 2-4 days.

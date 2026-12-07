# Stage 7 - Profit and repeatability

Goal: compare protected and unprotected fixed-seed seasons, complete repeated
patrol/alarm cycles, and verify avoided losses exceed control/response costs
before claiming economic viability.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Five public tools |
| Reachable | Pass | Cash gates |
| Executed | Pass | Install, patrol, alarm, investigate |
| Effective | Partial | Controls and cameras reduce loss; patrols do not |
| Observable/recoverable | Pass | Status and alerts |
| Settled/durable | Partial | Controls expire after 365 days with no renewal |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run |

## Trace

- Control cost: lighting 180000c, alarm 260000c, lock 45000c, GPS 120000c
  (`farm-security.ts:22-51`); coverage 0.2/0.28/0.12/0.22.
- Response costs: patrol 1200c, investigation 800c (`:66-67`).
- Expected avoided loss: severity loss * (1 - deterrence) per theft event.
- A control pays back only after enough theft events; with no runtime probe
  this cannot be established.
- Technical support: **partial** (patrols ineffective; controls expire).
- Economic viability: **not established**.

## Notes

- Because the control set is capped at 12 and duplicates are permanent, a
  long season ends with all controls expired and no way to replace them,
  which biases any later-year economics downward.

# Stage 4 - Deterrence

**Verdict: Partially functional.** Controls feed the factor; patrols do not.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Camera term | 0.25 loss share when a camera is installed - `farm-security.ts:473` (source-verified) |
| Control term | Multiplies `1 - coverage * condition` per live control - `farm-security.ts:476-492` (source-verified) |
| Persistence window | Skipped when `elapsed > persistenceDays` (365) - `farm-security.ts:482-489` (source-verified) |
| Power gate | Power-requiring controls skipped when unpowered - `farm-security.ts:490` (source-verified) |
| Exposure term | Failed/degraded fence/gate raise loss, capped 2x - `farm-security.ts:86-95,501` (source-verified) |
| Floor/ceiling | Clamped to [0.05, 1] - `farm-security.ts:502` (source-verified) |
| **Patrol dead in consumer** | `patrolled = siteId === undefined ? false : ...` - `farm-security.ts:498-500`; `theftNight` calls `theftDeterrenceFactor(next)` with no site - `src/farmbench/engine/finance/transfers-night.ts:179` (source-verified) |
| Stacking | Same control at 12 sites multiplies coverage to the 0.05 floor; only the overall cap bounds it - `farm-security.ts:476-502` (source-verified) |

## Trace

`theftDeterrenceFactor` is a real authority for controls: it is called by
`theftNight`, so installed controls reduce the cash loss. The patrol branch (0.9) is
unreachable from the theft path because no site id is passed, despite the comment
claiming a farm-wide fallback. See FS-01 and FS-02.

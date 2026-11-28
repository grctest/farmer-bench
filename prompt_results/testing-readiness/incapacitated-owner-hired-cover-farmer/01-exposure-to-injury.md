# 01 — Exposure to injury

**Docs:** `lat.md/community-welfare.md#Owner work capacity and wellbeing`. **Source:** `engine/owner-exposure.ts` (`appendOwnerExposure`, `ownerExposureHazard`, `consumeOwnerExposure`, `resolveOwnerExposure`), `engine/wellbeing-system.ts` (`ownerInjuryProbability`, `OWNER_IMMOBILE_DAYS`, `OWNER_RECOVERY_DAYS`, `slipRate`), `engine/labor-system.ts:380,479-488`. Evidence `S`,`R`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Accumulate hazardous-exposure events | single choke `resolveOwnerExposure` writes the seam; attribution from source/kind | guarded |
| Night injury roll | `ownerInjuryProbability` seeds from wellbeing/exposure; severity and cause published | guarded |
| `recoveryDaysRemaining` published | `ownerStatusPayload` + observation expose it (`observe.ts:2732`) | guarded |
| `blockedCapabilities` published | `observe.ts:2739` | guarded |

## Runtime probe (`R`)

```
OWNER_IMMOBILE_DAYS  = {1:4, 2:14, 3:30}
OWNER_RECOVERY_DAYS  = {1:7, 2:21, 3:45}
isOwnerUnavailable(injured seam) = true ; (undefined) = false
```

## Verdict

**HELD.** Severity/cause/recovery/blocked capabilities are all state-derived and published. No fix recommended.

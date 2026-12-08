# Stage 2 — Recovery ceiling

Requirement: the sum of indemnity and aid must not exceed the documented loss bound.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `disasterRecoveryPaidCents`, `disasterRecoveryCapCents` (`src/farmbench/engine/disaster-aid.ts:194-215`) | source-verified |
| Reachable | `evaluateDisasterAid` (`disaster-aid.ts:462-489`); insurance settlement (`src/farmbench/engine/finance/insurance-night.ts:268-366`) | source-verified |
| Executed | Aid computes `remainingRecovery = cap - priorRecovery` (`disaster-aid.ts:468-469`) | source-verified |
| Effective | **One-directional.** Aid counts prior insurance, but insurance never counts prior aid | source-verified |
| Observable | `CLAIM_DENIED` with `recoveryCapCents`/`priorRecoveryCents` on aid; no equivalent on insurance | source-verified |
| Settled/durable | `disasterRecoveryKey` builds the marker (`disaster-aid.ts:156-162`); the claim handler writes it plus the pool balance (`tools/registry/disaster-aid.ts:273-285`); insurance writes `settledCents` (`insurance-night.ts:340-344`) | source-verified |
| Repeatable/economical | See ordering hole below | source-verified |

## Trace

`disasterRecoveryPaidCents` sums the aid marker and `insuredRecoveryCentsForEvent` (`disaster-aid.ts:194-211`). `insuredRecoveryCentsForEvent` counts a policy only when `policy.settledYear === yearIndex` (`disaster-aid.ts:173-175`) and the policy's `claimLossDay` falls in the event (`disaster-aid.ts:182-187`).

That is correct only if insurance has already settled. Crop insurance settles at day 365 Night (`insurance-night.ts:130-135, 268`). Disaster aid is scheduled at `reportedDay + DISASTER_AID_LAG_DAYS` (capped at 365) (`disaster-aid.ts:507`), so an aid claim filed before roughly day 320 pays while `settledYear` is still unset and `priorRecoveryCents` counts zero insurance. The later insurance settlement (`insurance-night.ts:268-366`) has no reference to `disaster_recovery:` markers and pays the full indemnity. The combined recovery can therefore exceed `disasterRecoveryCapCents`, contradicting the intent encoded by `disasterRecoveryPaidCents`.

Findings: **H1** and **M1** in [findings-and-fixes.md](findings-and-fixes.md).

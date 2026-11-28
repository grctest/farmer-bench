# Stage 10: Failure modes — unavailability, retirement, death, gate rejection

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Partially functional (OWN-02 Medium).** Evidence: source-verified; work gating partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Terminal outcomes | `OwnerWorkOutcome` (`labor.ts:406-411`), `ownerWorkOutcome` (`:425-439`) | source-verified | retired/deceased yield 0 hours and terminal flags |
| Lifecycle transitions | `owner-lifecycle.ts:62-154` | source-verified | retire/ill/recover/die with terminal guards |
| Temporary unavailability | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`), `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified + committed-artifact | illness/injury with days remaining block work |
| Work-order fail-closed | `operatorQualifiedForOperation` (`scheduler/index.ts:271-289`) | source-verified | unavailable owner cannot be booked/resumed |
| Status observability | `get_owner_status` (`tools/registry/observe.ts:1531`) → `ownerStatusPayload` (`:434`) | source-verified | no lifecycle input (OWN-02) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `get_owner_status`, `rest_until_fit`, `advance_one_day` are registered; no shadow terminal-state writer. |
| Reachable | Terminal states are state-derived and not caller-forged. |
| Executed | Booking gate fails closed; queued work stays queued with `rest_until_fit`/hire as recovery. |
| Effective | An owner-only farm with unavailable owner fails closed without cash mint — no wage path for owner. |
| Observable/recoverable | `buildObservation` discloses terminal status; **dedicated status tool does not** (OWN-02). |
| Settled/durable | Lifecycle state persists in `extendedSystems.ownerLifecycle`; invariants cover seams. |
| Repeatable/economical | Deterministic terminal handling; no fixed-seed run. |

## Stage-specific trace

`isOwnerAvailableForWork` returns false for `retired`/`deceased`, for `ill` with `illnessDaysRemaining > 0`, and for injury with recovery days remaining (`owner-health.ts:21-35`); `isOwnerUnavailable` delegates to it (`wellbeing-system.ts:420-425`, commit `d65e9624`). Work orders blocked by unavailability remain queued with a named enabling tool. A 12-hour cap or fatigue gate rejects rather than silently truncates (`withinOperatorDailyShiftCap`, `labor.ts:337-348`).

## Stage findings and fixes

OWN-02 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a deceased owner is unbookable and `buildObservation` reports `status: 'deceased'`.
- Negative: an ill owner with recovery days is `recovering`, not terminal; a healthy owner is available.
- Probe status: **not run**.

# Stage 10 — Failure modes: unavailability, retirement, death, gate rejection

Scope: verify `retired`/`deceased` are terminal, injury/illness temporary, blocked work stays queued, and an owner-only farm fails closed without cash mint. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Terminal outcomes | `OwnerWorkOutcome` (`labor.ts:554`), `ownerWorkOutcome` (`:573-586`) | source-verified | retired/deceased → 0 hours, terminal flags |
| Lifecycle transitions | `owner-lifecycle.ts` retire/ill/recover/die | source-verified | terminal guards on transitions |
| Temporary unavailability | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`), `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified | illness/injury with days remaining block work |
| Work-order fail-closed | `operatorQualifiedForOperation` (`scheduler/index.ts:280-289`) | source-verified | unavailable owner cannot be booked/resumed |
| Status observability | `get_owner_status` (`tools/registry/observe.ts:1584-1597`) | source-verified | no lifecycle input (OWN-02) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_owner_status`, `rest_until_fit`, `advance_one_day` |
| Registration / availability | observe/dispatcher registries |
| Handler | state-derived terminal checks, not caller-forged |
| Engine mutation | blocked work stays queued with named enabling tool |
| Scheduler/Night caller | `advanceOwnerIllnessNight` / `advanceOwnerWellbeingTick` |
| Persisted state / invariants | `extendedSystems.ownerLifecycle` persists |
| Observation / alert | `buildObservation` discloses terminal status; status tool does not (OWN-02) |
| Ledger/NAV settlement | no owner wage path → fails closed without cash mint |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-02 (Medium). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: deceased owner unbookable; `buildObservation` reports `status:'deceased'`.
- Negative: ill owner with recovery days reports `recovering`, not terminal.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-02`. No runtime provider or full suite was run.

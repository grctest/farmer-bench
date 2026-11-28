# Stage 1 — Orientation

Do observation tools surface owner hours, injury/illness status and `record_ancillary_income` before booking?

## Intent (docs)

`lat.md/community-welfare.md#Owner work capacity`: `ownerStatusPayload` publishes condition, capacity, cause and blocked capabilities to `get_owner_status`, and `buildObservation` adds an `owner` view.

## Source-verified

- `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload:434-459` publishes `unavailable`, `condition`, `recoveryDaysRemaining`, `capacityMultiplier`, `blockedCapabilities`; `buildObservation` includes the owner view. **[source-verified]**
- `tools/registry/finance.ts:1953` (`record_ancillary_income`) is registered with a description that states published phase/season caps and owner-hour gating. **[source-verified]**

## Verdict

**Works.** The agent can see owner availability before committing off-farm work. No finding on this stage.

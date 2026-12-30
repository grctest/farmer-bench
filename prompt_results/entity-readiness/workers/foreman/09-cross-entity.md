# 09 — Foreman duties and interactions with crops, herds, machines and stakeholders

**Stage verdict: Partially functional (source-verified).**

## Trace

| Allowed chore | Engine seam | Effect |
|---|---|---|
| `water_round` / `water_rounds` | `recordWateringRound` (`water-operations.ts:193`) | appends an `IrrigationEventState` to `state.water`, stamps `lastIrrigationDay` |
| `feeding_assist` | `recordCareTask(..., 'feed')` (`care.ts:515`) + `creditCareReserves` | herd care ledger entry and feed reserve credit |
| `forage_cut_check` | `recordCareTask(..., 'inspect')` (`care.ts:515`) | herd inspect row |
| `parts_run` | `recordChoreUpkeep` (`upkeep.ts:182`) | bounded `upkeep` row (machinery) |
| `ditch_mowing` | `recordChoreUpkeep` | `upkeep` row (land) |
| `fence_patrol` | `recordChoreUpkeep` | `upkeep` row (fences) |
| `lane_culvert_check` | `recordChoreUpkeep` | `upkeep` row (structures) |
| `records_filing` | `recordCertificationPractice` (`certifications.ts:985`) | only when `targetId` matches a live application |
| Review | `verifyTask` | updates ticket `reviewState`/status and pay escrow |

Observation publishes `spanUsed`/`spanLimit`, `directReports`, `reviewThreshold`/`autoVerify`, `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill`, `reviewBacklog` and a `crew:foreman_blocked_order` alert, so an agent can see why spray/harvest cannot be directed to a foreman.

## Evidence matrix

| Claim | Evidence class |
|---|---|
| All allowlisted chores reach a persisted engine seam (except targetless records_filing) | source-verified |
| Observation discloses span, policy, allow/block lists and review backlog | source-verified |
| Blocked spray/harvest order raises a specific alert | source-verified |
| Runtime watering/care effect | not re-probed |

## Gaps

- **FOR-10 (Low):** targetless/unresolvable `records_filing` is accepted, consumes hours/pay and files no record.
- **FOR-02 (Medium):** the two lists are published together without tool scope.

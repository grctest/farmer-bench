# Stage 2 - Planting

Plant one companion per field with `plant_intercrop`, paying engine-priced seed cost and creating standing forage.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | Registered once at order 151 (`src/farmbench/tools/registry/intercropping.ts:22-45`). Handler reads `fieldId`/`field_id` and `companionId`/`companion_id`; the generated fallback schema could not be fully read without the lat CLI, so provider-key parity is not re-probed. |
| Reachable | Pass | Phase `M/A/E`; requires a real field, cash and no active unterminated companion. |
| Executed | Pass | Direct engine mutation; no work order. |
| Effective | Pass | Writes `field.intercrop`, adds profile forage and posts seed cost. |
| Observable/recoverable | Partial | Rejections are specific codes but data is thin (`PRECONDITION_FAILED` carries only field/companion). |
| Settled/durable | Pass | Ledger cash balance is recomputed from the posting; state persists on the field. |
| Repeatable/economical | Partial | Replanting is allowed immediately after termination; no same-year cooldown. |

## Trace

- **Tool/schema:** `plant_intercrop` (`M/A/E`), action `plant_intercrop`, domain `field_work` (`src/farmbench/tools/registry/intercropping.ts:25-30`). Handler aliases: `fieldId`/`field_id`, `companionId`/`companion_id` (`32-36`).
- **Registration/availability:** `intercroppingToolEntries` order 151 (`src/farmbench/tools/registry/intercropping.ts:22-24`); no `available` predicate; phase-gated by the entry.
- **Handler:** validates companion through `isIntercropId`, calls `plantIntercrop(state, fieldId, companionId, state.clock)` and maps failure to `{fieldId, companionId}` (`src/farmbench/tools/registry/intercropping.ts:32-43`).
- **Engine mutation:** `plantIntercrop` rejects unknown field, fish-pond field, unknown profile, an existing unterminated companion and insufficient cash; charges `max(1, round(acres * seedCostCentsPerAcre))`; writes a new `intercrop` record with `grazing: []` and adds `profile.forageKgHa` to `field.forageKgHa` (`src/farmbench/engine/intercropping.ts:161-213`).
- **Scheduler/Night caller:** none. This is a direct mutation, as the prompt specifies.
- **Persisted state/invariants:** `FieldState.intercrop` (`companionId`, `plantedYearIndex`, `plantedDay`, `grazing`) and `forageKgHa`; invariants require a published id and valid planted day (`src/farmbench/engine/state/invariants-extra.ts:503-520`).
- **Observation/alert:** `get_intercrop_status` lists the field; `intercropAlerts` publishes standing-cover and graze-floor alerts (`src/farmbench/engine/intercropping.ts:529-566`).
- **Ledger/NAV:** `pay` debits `seed` and credits `cash`, then derives `finance.cashCents` from `accountBalanceCents` (`src/farmbench/engine/intercropping.ts:139-159`, `201-207`).
- **Source symbol:** `src/farmbench/engine/intercropping.ts#plantIntercrop`; registry `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`.
- **Evidence class:** source-verified.

## Stage result

Planting is live and engine-owned. The main economic caveat is that a terminated stand can be replaced immediately in the same year and banks the full per-cover N credit again at 30 days (IC-60-5).

# Stage 2 — Establishment and block creation

Result: **fully functional** (source-verified). Gates E/R/X/F/O/S/P pass for the
normal path.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `establish_perennial_block`, order 146.6, `field_work`, phase `M/A/E`, hand-written closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`; `REQUIRED_TOOL_ARGS` gives three named alternatives. | source-verified |
| Reachable | No domain/state gate; `perennialCapacityGate` enforces `PERENNIAL_OWNER_HOURS.establish = 4` against `OWNER_OPERATOR_BANDS.maxHoursPerDay` when the wellbeing seam exists, with an explicit advisory disclosure when absent. | source-verified |
| Executed | Inline handler validates identities → capacity gate → `establishBlock` → `chargePerennialHours`. No dispatcher probe. | source-verified (dispatcher not probed) |
| Effective | Writes a `perennialBlock` record, appends a `PERENNIAL-<fieldId>` structure at condition 100, posts one `equipment`/`cash` ledger pair. | source-verified |
| Observable | Success data carries `fieldId`, `costCents`, `navAssetId`, optional `successorDiseasePressure`. Rejection carries `validKinds`/`trainingSystems` for unknown ids. | source-verified |
| Settled/durable | `finance.cashCents` re-derived from `accountBalanceCents(ledger,'cash')`; structure persists; invariants validate the block. | source-verified |
| Repeatable | Input state is never mutated; a failure returns the original state. | source-verified |

## Complete trace

- **Tool/schema.** `tools/registry/perennial-blocks.ts:138-238`. Alias set
  admitted by the schema and by `normalizeToolArgKeys` (`crop_id` is in
  `TOOL_ARG_KEYS_BY_NAME`, `REQUIRED_TOOL_ARGS`). `field_work` is in
  `registry.ts#DRY_RUN_DOMAINS` (`:235-247`), so the declared `dry_run` flag is
  wrapped by `withDryRunEntries` and a preview is offered (source-verified).
- **Handler.** `stringArgAny` resolves the aliases; unknown crop/training returns
  `UNKNOWN_PRODUCT` with `validKinds` and `trainingSystems`; owner-hour overflow
  returns `OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'` (`:201-235`).
- **Engine mutation.** `engine/perennial-blocks.ts#establishBlock` (`:398-509`):
  - unknown field → `UNKNOWN_FIELD`; existing block, same-year harvest or
    same-year removal → `PRECONDITION_FAILED`; occupied by pond/crop stand/
    enterprise/energy → `FIELD_OCCUPIED`.
  - `costCents = perennialBlockValueCents(...)`; cash < cost → `INSUFFICIENT_FUNDS`.
  - Writes `{cropId, trainingSystem, establishedYearIndex, establishedDay,
    cropLoadPct: profile.targetCropLoadPct, yieldHistory: []}` (`:449-465`),
    plus disease stamp when `orchardReplantSuccessorPressure > 0`.
  - `postLedgerEntry` debits `equipment`, credits `cash` exactly once (`:467-479`).
  - `blockAsset = { id: 'PERENNIAL-<fieldId>', condition: 100,
    resaleValueCents: perennialBlockValueCents(...) }` (`:480-487`).
- **Scheduler/Night caller.** None: the action is synchronous. Owner hours are
  charged through the wellbeing seam, sharing the scheduler's daily cap.
- **Persisted state/invariants.** `FieldState.perennialBlock`, `structures[]`,
  ledger, `finance.cashCents`. `assertStateInvariants` checks block crop id,
  training system, day, load and bounded history; the hub checks ledger balance
  and structure id uniqueness (but does not tie the block to exactly one
  structure — finding PG-12).
- **Rollback.** Pure functional style: every rejection returns the original
  `state`; the ledger post is built before any state is returned (source-verified).
- **Observation.** `get_perennial_status` reports the new block, cost, salvage
  and payback warning; `get_field_status` exposes the block view.

## Regressions

- Positive (not run): a clean field with sufficient cash establishes exactly one
  `PERENNIAL-F-<id>` structure at condition 100 and one balanced ledger pair.
- Negative (not run): insufficient cash or a standing crop leaves field, ledger,
  cash and structures byte-identical; a stale structure must not produce a
  duplicate id (not enforced today — PG-12).

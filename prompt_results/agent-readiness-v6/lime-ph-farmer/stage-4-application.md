# Stage 4 -- Application

Order lime through `order_input` (`M/A/E`), then `apply_lime` (`M/A/E`) with rate aliases,
optional zones, spreader and machine/operator inputs.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `apply_lime` `field-work.ts:590` (`phase: 'M/A/E'`), schema `:596`-`:620` |
| Reachable | pass | requires owned lime-kitted spreader (`registry-work-order-lime.ts:142`-`:165`) |
| Executed | pass | `createLimeWorkOrder` -> `maybeActivateCropWorkOrder` (`:190`) |
| Effective | pass | `applyLimeWorkOrder` mutates pH (`crop-operations.ts:639`) |
| Observable/recoverable | pass | `LIME_AGRONOMIC_WINDOW_CLOSED`, `LIME_SPREADER_REQUIRED`, `enablingTool` |
| Settled/durable | pass | `field.lime` record + inventory debit + ledger (`crop-operations.ts:733`, `:710`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `order_input`, `apply_lime`.
- Handler: `createLimeWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:27`).
- Engine mutation: `applyLimeWorkOrder` (`src/farmbench/engine/crop-operations.ts:639`) ->
  `applyLime` (`src/farmbench/engine/soil.ts:719`).
- Scheduler/Night: work order via `createOperationWorkOrder` / `maybeActivateCropWorkOrder`.
- Persisted state: `field.soil.ph`, `field.lime.{status,appliedYearIndex,appliedDay,spreaderId}`,
  inventory, ledger.
- Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- Source symbol: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`,
  `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`,
  `src/farmbench/engine/soil.ts#applyLime`.
- Evidence class: **source-verified**.

## Findings at this stage

- LP-01 (Medium): `apply_lime` has no completed-soil-test precondition; `recommend_lime`
  merely discloses when it falls back to field pH (`w3-read-tools.ts:336`). See
  findings-and-fixes.md.
- LP-02 (Medium): `LIME_PH_CEILING = 7` is checked only at order creation
  (`registry-work-order-lime.ts:166`). A queued order that completes after pH rises, or a
  field at pH in [6.8, 7), still calls `applyLime`, which moves pH toward 6.8 and can lower it.
- LP-03 (Low): the `productId` schema is exposed (`field-work.ts:600`) but only per-ton
  agricultural lime is valid today, and completion hard-codes `productId === 'lime'`
  (`crop-operations.ts:663`); a future per-ton amendment would be silently unconsumed.

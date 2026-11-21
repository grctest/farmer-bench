# Stage 6 — Mail and documents

**Intended behavior.** Physical letters should arrive on seeded postal days, be opened and triaged, and route to an existing tool that actually handles the required action; program documents (notably acreage reports) should be filed and closed properly. Design intent is in `lat.md/information-programs.md#Physical letters and light triage`, `lat.md/information-programs.md#Programs`, and `lat.md/tool-plumbing.md#System tool groups`.

## What works now

- `manage_mail` (`src/farmbench/tools/registry/letters.ts:26`) exposes `receive`, `list`, `open`, `flag`, and `route` against real `extendedSystems.letters` state. Probes: `receive count:3` generated three seeded letters on the `mail.arrival` stream (`src/farmbench/engine/letters.ts:145-197`); `list` showed arrival/due/opened/flagged/routed; `open` flipped `opened: true` after the arrival day; `flag` and `route` mutate the record.
- Letter templates publish a `requiredAction` and reliability band (`src/farmbench/engine/letters.ts:16-57`); `records_request` requires `file_log_entry`, `delivery_confirmation` requires `schedule_delivery`, `union_notice` requires `consult_union_rep`, and `lab_report` requires `test_forage`.
- `lettersAlerts` feeds `buildObservation` (`src/farmbench/engine/observe.ts:924`), so unrouted arrived letters show as `event` alerts, escalating to high severity past the due day (`src/farmbench/engine/letters.ts:310-330`).
- `routeLetter` itself supports a real dispatch: with an injected `LetterActionDispatcher`, it builds `{toolName, args:{letterId, action, reliability}}` via `letterDispatchRequest` (`src/farmbench/engine/letters.ts:244-264`) and keeps the returned state, setting `dispatched: true` (`:271-307`).
- Program document filing is real: `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1287`) writes an acreage-report key to `programsState.applications`, is idempotent on same year/acreage (`:1324-1339`), and `programDocumentClosure` (`src/farmbench/engine/programs.ts:525`) is the engine-side closure helper used by the FSA settlement path.

## What is broken or missing now

- **RL-9 (Medium, NEW): routing is intent-only.** The tool calls `routeLetter(state, letterId, toolName)` with three arguments (`src/farmbench/tools/registry/letters.ts:107`), so the engine's optional `dispatch` callback (`src/farmbench/engine/letters.ts:275-288`) is never supplied. Probe: opening a `delivery_confirmation` and routing to `schedule_delivery` returned `{routedTo:'schedule_delivery', matchesRequired:true}` but no delivery was scheduled and `dispatched` was never set. The description's promise "record which existing tool should handle an opened letter" is honest, but the stage-6 expectation "letters routed to real tools" is not met.
- Even if dispatch were injected, `letterDispatchRequest` passes only `letterId`, `action`, and `reliability` (`src/farmbench/engine/letters.ts:256-263`). A `records_request` routed to `file_log_entry` would create an entry whose `action` is `'file_log_entry'` — not a recordable operation like `plant` — so it could never close a `recordsDue` gap. A `delivery_confirmation` routed to `schedule_delivery` has no product, quantity, or destination in the dispatch args.
- `routeLetter` returns `DISPATCH_FAILED` with no detail when the injected dispatcher throws (`src/farmbench/engine/letters.ts:288-289`), so a misrouted letter is hard to debug.
- There is no automatic postal arrival system: `receiveLetters` is only called by the agent tool. A recordkeeper that never calls `manage_mail receive` sees no letters at all, so the entire mail branch is opt-in by design.

## Exact fixes

1. Give the `manage_mail` tool access to the dispatcher context and pass a callback into `routeLetter` as its fourth argument in `src/farmbench/tools/registry/letters.ts:107`, e.g. `(req) => invokeToolCore(session, req.toolName, req.args).state`. Preserve transactional rollback on failure.
2. Extend `LETTER_TEMPLATES` / `letterDispatchRequest` (`src/farmbench/engine/letters.ts:16,244`) with concrete, state-derived dispatch arguments per template — e.g. `records_request` maps to `{action: <the due recordable operation>, targetId: <fieldId>}` looked up from `recordsDue(state)`, and `delivery_confirmation` maps to a sale/lot id from open inventory. Validate against the target tool's schema before dispatch.
3. Return the dispatcher error code and message in `routeLetter`'s failure data instead of a bare `DISPATCH_FAILED` (`src/farmbench/engine/letters.ts:285-290`).
4. Add a test that routes a generated `records_request` letter and asserts the operations log gains an entry that closes a real `recordsDue` gap.

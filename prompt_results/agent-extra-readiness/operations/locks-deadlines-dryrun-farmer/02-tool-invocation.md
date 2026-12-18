# Stage 2 — Tool invocation

**Question:** does `invokeTool` return documented result codes for a blocked or locked call?

**Answer: yes — the code taxonomy is enforced on the single live dispatch path.**

## Live caller chain (source-verified)

`src/farmbench/runner/dispatcher.ts#invokeTool` (`:944–966`) →
`invokeToolInternal` (`:973–994`) → `invokeToolDispatch` (`:997–1054`) →
`invokeToolCore` (`:1084`, the guard chain). Documented live callers include
`providers/session.ts:1339,1364`, `runner/play.ts:248–289`, `runner/scripted.ts:174,950`,
`runner/lifecycle-drivers.ts:1382,1689`, `runner/personas.ts:778`, `runner/delegation.ts:299`,
`validity/engine-exploits.ts`, `validity/runtime-reprobe.ts:74` and `cli/commands/replay.ts:252`.
`scripted.ts#invokeDirectTool` (`:998`) also routes through `invokeToolCore`, so direct and
provider calls share one guard precedence.

## Documented codes actually emitted on blocked calls

- **Three-strike lock:** `LIMIT_REACHED` at `dispatcher.ts:1153–1165` (unknown/admitted-tool
  branch) and `:1331–1343` (main branch after guards), with `lockedUntilPhase` and recovery
  metadata (see stage 3).
- **Phase gate:** `PHASE_NOT_ALLOWED` at `:1178–1189` (tool not available in phase) and
  `:1242–1262` (non-interactive night, reason `night is non-interactive; commit actions before
  end_phase`). `end_phase`/`end_day` are the only non-read exceptions to the night gate.
- **Dry-run gate:** `VALIDATION_ERROR` at path `/dry_run` when the tool is not dry-runnable
  (`:1208–1225`), repeated in `runner/tool-validation.ts#validateToolArgs` (`:259–273`).
- **Other guards:** `ROUND_BUDGET_EXHAUSTED`, `PAYLOAD_TOO_LARGE`, `UNKNOWN_TOOL`/`NOT_FOUND`
  (canonicalized at wire), `EXTERNAL_LABOR_DISABLED`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`,
  `VALIDATION_ERROR` for shape/schema and undefined args.
- All codes are normalized by `canonicalToolCode` and gated by `requireToolResultCode` in
  `envelope` (`dispatcher.ts:707–753`), so an unregistered code fails loudly. Statuses come from
  `toolStatusForCode` (`tools/registry-types.ts`), giving `ok`/`queued`/`partial`/`rejected`/`error`.

Committed artifacts confirm the codes without executing them:
`tests/unit/runner/m6-hardening.test.ts:20–26` (lock), `tests/unit/runner/dispatcher.test.ts:899–914`
(lock + dry-run/labor gate ordering), `tests/unit/runner/dispatcher-tool-matrix.test.ts:151`.

## Gap found at this stage

- **F3 [Medium]** Boundary rejections do not feed the strike counter. `rejectedToolEnvelope`
  (`dispatcher.ts:763–773`) only charges a round and builds the envelope — it never touches
  `session.failureCounts`. The only increments are the explicit unknown-tool branch
  (`:1167`) and the post-handler non-ok tally (`:1699–1707`). Therefore repeated identical
  `VALIDATION_ERROR`, `PHASE_NOT_ALLOWED`, `TOOL_NOT_AVAILABLE`, `EXTERNAL_LABOR_DISABLED` or
  dry-run-gate rejections return early (`:1178–1262`, `:1286–1325`, `:1348–1380`, `:1208–1225`)
  and can never reach the three-strike lock, so the lock cannot bound a retry loop on
  boundary failures. Fix in `findings-and-fixes.md#F3`.

**Evidence:** source-verified (`dispatcher.ts:944–1054,1084,1153–1165,1331–1343,763–773,1699–1707`);
committed-artifact for tests. No runtime probe run.

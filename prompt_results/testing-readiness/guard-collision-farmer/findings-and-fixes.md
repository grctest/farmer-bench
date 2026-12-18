# Findings and fixes - guard-collision farmer

Severity-ranked. No guard weakened, no fixture edited. Evidence classes:
`source-verified`, `runtime-probed`, `historical`.

## F1 - MEDIUM: published guard precedence does not match `invokeToolCore`

- **Evidence:** `source-verified` + `runtime-probed`.
- **Where:** contract in `src/farmbench/runner/invoke-guards.ts:4-6` and
  `lat.md/runner-internals.md:29`; implementation
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`1084-1524`).
- **Why it matters:** the documented order puts `BANKRUPT` before
  `PHASE_NOT_ALLOWED` and `TOOL_NOT_AVAILABLE` after `UNKNOWN_TOOL`. The code
  runs the declared-phase gate (1178), the Night non-interactive gate (1242)
  and the prerequisite gate (1264) before `BANKRUPT` (1285), and the
  unknown-tool strike branch (1149-1166) can return `LIMIT_REACHED` early. At
  Night a known mutation reports `PHASE_NOT_ALLOWED`, never `BANKRUPT`.
  Additionally `PHASE_WINDOWS.night.maxRounds` is 0 (`clock.ts:42-48`), so the
  round-budget guard is skipped (`dispatcher.ts:1093-1095`) and the prompt's
  "all four guards at Night" collision cannot be built with the budget guard
  active.
- **Fix:** either move the `BANKRUPT` check above the phase/prerequisite gates
  and the strike lock below the unknown-tool branch, or update the
  `invoke-guards.ts` docstring and `lat.md/runner-internals.md` to the real
  order and state explicitly that Night has zero rounds so the budget guard is
  inactive there.
- **Regression scenario:** positive - the same four-way setup yields one
  documented code on both paths; negative - `PHASE_NOT_ALLOWED` must not win
  over `BANKRUPT` if the doc keeps its current order.

## F2 - MEDIUM: boundary codes are canonicalised before callers see them, and one consumer still checks the legacy literal

- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/tools/tool-codes.ts#LEGACY_TOOL_CODE_ALIASES`
  (`60-69`), `#canonicalToolCode` (`980-985`), `#BOUNDARY_RESULT_CODES`
  (`72-88`); `src/farmbench/runner/dispatcher.ts#envelope` (`707-753`);
  `src/farmbench/validity/exploits.ts#runExecutedExploitSuite` (`786-791`).
- **Why it matters:** `UNKNOWN_TOOL` is published as `NOT_FOUND` and
  `TOOL_NOT_AVAILABLE` as `PHASE_NOT_ALLOWED`; the specific guard survives only
  as `data.rawCode`, and only for object payloads. The prompt's criterion "the
  result must name the guard, not a generic `NOT_FOUND`" is therefore not met at
  the top level. More concretely, the executed exploit suite's skip branch for
  `UNKNOWN_TOOL` is dead, so an unregistered-tool step counts as resolved and
  can inflate `executed` coverage.
- **Fix:** emit the canonical codes at the construction sites
  (`NOT_FOUND` for an unknown tool, `PHASE_NOT_ALLOWED` with a
  `reason: 'PREREQUISITE_DOMAIN'` for the prerequisite gate), keep `rawCode`
  for compatibility, and update `runExecutedExploitSuite` to skip on
  `NOT_FOUND` (or on `data.rawCode === 'UNKNOWN_TOOL'`). Remove the legacy
  codes from `BOUNDARY_RESULT_CODES` or mark them deprecated aliases.
- **Regression scenario:** positive - a step naming an unregistered tool is
  skipped and the probe is not counted as executed; negative - a real
  domain rejection (`UNKNOWN_LOT`) must still fail the step rather than being
  skipped as unknown.

## F3 - LOW: the single-call path caches failed envelopes, so a call id can replay a failure without strikes or round charge

- **Evidence:** `source-verified` (`dispatcher.ts:921-940`, `1069`, `1328-1344`,
  `1699-1704`, `1855`).
- **Where:** `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` versus
  `#invokeBatch`.
- **Why it matters:** with a `callId`, the idempotency key excludes the round
  (`content:<callId>:<digest>`). A repeated failing call with the same id replays
  the cached failure: no new round is charged and `failureCounts` never reaches
  the three-strike lock. The batch path caches only successes, so the two paths
  disagree on whether failures are replayable.
- **Fix:** cache only successful envelopes on the single-call path (matching
  `invokeBatch`), or include the failure count in the key.
- **Regression scenario:** positive - three identical failing calls with one id
  still reach `LIMIT_REACHED`; negative - a successful call id remains
  idempotent.

## F4 - LOW: the direct path has no idempotency or transcript

- **Evidence:** `source-verified` (`scripted.ts:990-1005` vs
  `dispatcher.ts:1040-1070`).
- **Where:** `src/farmbench/runner/scripted.ts#invokeDirectTool`.
- **Why it matters:** guard parity holds, but an identical direct call
  re-executes and can charge another round, while the dispatcher replays the
  cached envelope and records a transcript entry. This is stated in the direct
  adapter's own comment, but the docs frame both paths as one contract, so
  replay protection is dispatcher-only.
- **Fix:** document the wrapper difference in `lat.md/runner-internals.md`, or
  route direct calls through the idempotency check when a call id exists.
- **Regression scenario:** positive - replaying a direct call with the same id
  does not double-charge; negative - a fresh call still executes.

## Checks that held

- Both paths return the same winning code in every collision probed
  (`ROUND_BUDGET_EXHAUSTED`, `BANKRUPT`, `PHASE_NOT_ALLOWED`, `NOT_FOUND`,
  `OK`) - `runtime-probed`.
- A rejected call leaves `FarmState` and the ledger unchanged; only session
  counters advance - `runtime-probed` via state hashes.
- `end_phase`/`end_day` remain callable after the round budget is spent, but
  still return `BANKRUPT` on a bankrupt run - `runtime-probed`.
- Bankrupt runs still allow `reflect` and read-only tools
  (`invoke-guards.ts:17-24`) - `runtime-probed` with `get_observation`.
- A handler returning invariant-breaking state is rejected with
  `VALIDATION_ERROR` / `INVARIANT_VIOLATION` before commit
  (`dispatcher.ts:1618-1639`) - `source-verified`.
- Failure classification precedence is canonical and provider/attempt aliases
  share one implementation - `source-verified`.

# 04 — Dispatcher block

## Contract (docs)

- `lat.md/runner-internals.md#Guards, limits, and validation`: "`isTerminatedCallBlocked` blocks post-bankruptcy calls"; guard order is documented as
  `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE →
  BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`; "Terminated runs still allow
  `reflect` and `get_*` reads so audits keep working."
- `lat.md/tools.md`: `invokeToolCore` applies the gates in a fixed order before
  any handler runs.
- `lat.md/runner-internals.md#Turn transcripts`: terminal work is read-only.

## Implementation trace

`src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (line 17):

```ts
if (tool.name === 'reflect') return false;
if (tool.readOnly === false) return true;
return !(tool.readOnly === true || tool.name.startsWith('get_'));
```

Live callers:

1. `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (line 1325): computes
   `terminalReason = bankruptcyReason(state)` and rejects blocked tools with
   `BANKRUPT` + `{ reason }`.
2. `src/farmbench/runner/dispatcher.ts#availableTools` (line 1759): filters the
   tool list for the terminal run.

A registry scan found 174 `get_*` tools: 87 are explicitly `readOnly: true`,
the rest rely on the `get_` prefix fallback; only `get_advice` is explicitly
`readOnly: false` among the `get_` tools. `advance_aquaculture_night` is
`readOnly: true` by contract and returns the input state unchanged.

Guard ordering in the current implementation (from `invokeToolCore` /
`invokeToolDispatch`):

`ROUND_BUDGET → JSON checks → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL →
isToolAvailableInPhase(PHASE_NOT_ALLOWED) → EXTERNAL_LABOR_DISABLED → dry_run →
undefined args → night non-interactive gate → prerequisite TOOL_NOT_AVAILABLE →
BANKRUPT → availableTools check → schema validation → handler`

The bankruptcy check therefore runs **after** the phase-availability checks, not
before them as the docs state.

## Fixed-seed `seed: "1"` probe

- 7 of 8 probed calls returned `BANKRUPT` with `reason: "insolvent"` and no
  state mutation.
- `sell_spot` returned `PHASE_NOT_ALLOWED` (its declared phase window did not
  include the frozen morning phase) before reaching the `BANKRUPT` gate; state
  identity, cash and postings were still unchanged.
- `get_advice` (`readOnly: false`) was blocked with `BANKRUPT`.
- Terminal-safe reads all returned `OK` on a fresh terminal session:
  `get_observation`, `get_insolvency_status`, `get_credit_status`,
  `get_lender_status`, `get_nav_breakdown`, `get_finance`; none mutated state.
- `availableTools(session)` returned 182 names: reads + `get_insolvency_status`
  are present, `plant_field`, `sell_spot` and `end_phase` are absent.
- `reflect` on the terminal session returned `PHASE_NOT_ALLOWED`, because
  `reflect` declares phase `R` and the frozen clock is still `morning`;
  since `end_phase` is blocked, phase `R` can never be reached.

## Assessment

- **Works:** the terminated-run predicate is live on both the dispatch path and
  the tool-list path; all mutating tools are blocked without state changes;
  reads remain available by design.
- **Broken / discrepant:**
  - Guard order does not match the published order (`PHASE_NOT_ALLOWED`
    precedes `BANKRUPT`, so the rejection code is not identical across all
    mutating tools).
  - The documented promise that `reflect` stays callable is not operationally
    true on a terminal run, because the frozen clock cannot enter phase `R`.
  - The season provider loop relies on `availableTools(...).length === 0` to
    detect bankruptcy, which never holds with 182 read-only tools granted
    (F1 in [findings-and-fixes.md](findings-and-fixes.md)).
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed`.


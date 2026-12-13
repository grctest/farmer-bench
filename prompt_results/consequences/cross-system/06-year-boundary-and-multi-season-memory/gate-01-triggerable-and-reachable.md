# Gate 01 — Triggerable and reachable

A public tool or Night path can create a late-season failure that the boundary could erase.

## Trace tuple

- **Public tool/action and schema**: tillage/planting, spray, `prune_perennial`-style block care, unpaid obligation tools, `sell_livestock`, `move_herd`, contract/standing actions, `end_phase`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler**: field, perennial, finance, livestock registry handlers.
- **Engine mutation**: soil pressure, block state, payable, disease, standing.
- **Scheduler/Night caller**: `agronomy`, `livestock`, `finance`, `markets` in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `FieldState`, perennial block state, `LedgerState`/obligations, `HerdState.disease`, buyer/neighbour standing.
- **Observation/alert**: year-stamped notices.
- **Recovery action**: rip, prune, repay, treat.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: [[src/farmbench/engine/tick.ts#runTick]].
- **Evidence class**: source-verified.

## Assessment

Each legacy surface can be degraded late in the year through a registered tool or the Night pass, and `end_phase` reaches the boundary. No gate-1 finding.

**Result: PASS.**

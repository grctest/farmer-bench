# Gate 06 — Observable and actionable

Disease/food-safety observations disclose severity, ids, deadline and enabling tool before sale or death.

## Trace tuple

- **Public tool/action and schema**: read tools named by `enablingTool` (`get_herd_status`, `get_food_safety_status`, `get_apiary_status`, `get_waste_status`).
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]; references validated by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler**: observation readers.
- **Engine mutation**: none.
- **Scheduler/Night caller**: `observation` slot.
- **Persisted state read**: disease, treatments, lots, holds, deadstock.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]], [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]], [[src/farmbench/engine/care.ts#recordHerdDiagnostic]].
- **Recovery action**: enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: `noticeEnablingTool` (`observe-alerts.ts:3958`), `herdDecisionProjection` (`:3615`).
- **Evidence class**: source-verified.

## Assessment

Disease, standstill, withdrawal, residue and deadstock alerts carry affected herd/lot ids, severity and a registry-validated enabling tool; diagnostics are persisted with the herd. Refusal codes map to tools through `livestockSaleEnablingTool`.

Caveat: alerts whose id matches no mapping can omit `enablingTool`; which live ids fall through needs runtime observation, which was not re-probed.

**Result: PASS with fall-through caveat.**

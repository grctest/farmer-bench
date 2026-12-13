# Gate 06 — Observable and actionable

Storage/cold-chain alerts disclose severity, lot ids, deadline and enabling tool before refusal.

## Trace tuple

- **Public tool/action and schema**: read tools named by `enablingTool` (`get_storage_status`, `get_dairy_status`, `get_food_safety_status`, `manage_storage`).
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]; validated by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler**: observation readers.
- **Engine mutation**: none.
- **Scheduler/Night caller**: `observation`.
- **Persisted state read**: lots, tank, holds.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#postharvestAlerts]], [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]], [[src/farmbench/engine/observe.ts#buildObservation]].
- **Recovery action**: enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: `postharvestAlerts` (`observe-alerts.ts:2209`), `noticeEnablingTool` (`:3958`).
- **Evidence class**: source-verified.

## Assessment

Storage and postharvest alerts carry lot ids, severity and a validated enabling tool, and the pre-sale storage risk view is exposed through `get_storage_status`. Three readout divergences mean the advisory can understate what the buyer gate will do (F1 co-storage, F2 next-day spoilage, F3 dockage formula), but each still points at a real tool. The honey/flower/fish holds map to apiary/status tools.

**Result: PASS with F1–F3 caveats.**


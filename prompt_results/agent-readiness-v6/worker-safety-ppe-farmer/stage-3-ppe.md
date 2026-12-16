# Stage 3 - PPE (buy, stock, hazard factor)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `buy_ppe` registered once in `src/farmbench/tools/registry/labor.ts#laborToolEntries`; item ids come from the engine PPE catalog. |
| Reachable | pass | Requires cash; the handler validates `ppeId` against the catalog and `quantity` as a positive integer. |
| Executed | pass | `src/farmbench/engine/labour-compliance.ts#buyPPE` increments the bounded PPE lines (at most 12) and posts cash. |
| Effective | pass | `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` is read by the Night injury roll (`src/farmbench/engine/labor-system.ts#rollInjury` call at line 828) and by machinery hazard, so stock changes measured outcomes. |
| Observable / recoverable | pass | `get_safety_status` publishes `ppeStock`, per-line stock and `ppe.factor`; `enablingTool: 'buy_ppe'`. |
| Settled / durable | pass | Cost posts once; lines persist under the labour invariant. |
| Repeatable / economical | pass (technical) | Repeat purchases accumulate; profit is stage 7. |

## Trace

- Tool: `buy_ppe {ppeId, quantity}`.
- Registration: `laborToolEntries`.
- Handler: `buyPPE`.
- Engine mutation: PPE stock lines + ledger.
- Night caller: `rollInjury` consumes `ppeHazardFactor`.
- Persisted state: labour PPE lines (cap 12).
- Observation/alert: safety status PPE block.
- Ledger/NAV: cash debit.
- Exact symbols: `buyPPE`, `ppeHazardFactor`, `rollInjury` (module-private, `labor-system.ts:245`, called at `:828`).

## Notes

No defect found. `rollInjury` being module-private is documentation-only drift (Low, WSP-05).

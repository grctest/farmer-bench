# Deadstock-versus-cull farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Deadstock has only disposal deadlines and costs; saleable live culls are the only real sale path. Scope is cull-to-cash transmission while deadstock stays a cost/compliance path.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Ready with residual observability/scoping gaps.** Deadstock compliance is not advisory: `deadStockCompliance` gates a priced disposal, late disposal posts a fine and health hit, and `DEADSTOCK_NOT_SALEABLE` is a registered explicit rejection reached by both sale outlets before any quote or cash. Runtime probe confirmed disposal posts 5,000c and the cull path settles 114c. Remaining gaps: the observation disposal hint names the wrong tool, scoped dead ids on a herd without an individual table are silently ignored, and nightly compounding is gated to `realism_v1`/opt-in.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/environmental-systems.md#Waste handling`, `lat.md/livestock.md#Herds`, `lat.md/compliance-trade.md#Food safety`, `lat.md/community-welfare.md#Animal care`, `lat.md/tool-plumbing.md#Livestock tools`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Disposal slice live; enablingTool hint wrong. |
| 2. Deadstock clock | [stage-2-deadstock-clock.md](stage-2-deadstock-clock.md) | 24–72h deadline from severity, live reader. |
| 3. Compliance gate | [stage-3-compliance-gate.md](stage-3-compliance-gate.md) | Late disposal posts fine + health hit. |
| 4. Disposal path | [stage-4-disposal-path.md](stage-4-disposal-path.md) | `husbandry_task task=dispose` posts renderer/compost cost. |
| 5. Cull path | [stage-5-cull-path.md](stage-5-cull-path.md) | `sellLivestock` real, gate authoritative. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | Engine quote authoritative; caller price ignored. |
| 7. Negative test | [stage-7-negative-test.md](stage-7-negative-test.md) | Explicit rejection for real dead ids; silent ignore for bogus scope on herd-level state. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-03. |

## Cross-cutting source facts

- `deadStockDeadlineHours` / `deadStockCompliance` are `engine/waste-system.ts:239` and `:252`; live callers are `engine/livestock-husbandry.ts:1380` (`disposalClock`), `:1415`, `:1448-1449` (`staleDisposalClock`).
- Disposal tool: `tools/registry/animal-care.ts:301` (`husbandry_task`), `dispose` branch at `:584-677`; renderer 5,000c, compost 1,500c, late fine via `LATE_DISPOSAL_FINE_CENTS` at `:658-676`.
- `DEADSTOCK_REJECTION_CODE` resolves to the registered `DEADSTOCK_NOT_SALEABLE` (`tools/livestock/registry-livestock.ts:149-153`; registered in `tools/tool-codes.ts:210,695`).
- `livestockSaleGate` rejects dead ids at `engine/livestock-sale-gate.ts:380-397`; `sellLivestock` adds a second scoped check at `registry-livestock.ts:2268-2289`.
- Observation disposal slice: `engine/observe-views.ts:885-916`, currently `enablingTool:'manage_livestock'`.

# Used-equipment-sale farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Resale value scaled by condition with gain/loss posting and work-order binding. Scope is equipment resale value flow only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Partially ready.** `sell_machine` is exposed, engine-quoted, posts cash and a balanced gain/loss, and `MACHINE_IN_USE` blocks machines bound to work orders. The suspected "advisory-only condition helpers" are live at settlement. The residual high-severity defect is a valuation-basis mismatch: repairing an opening-fleet machine collapses its NAV to the haircut basis while the reported repair gain uses a different basis. Caller price keys on `sell_machine` are silently ignored rather than echoed.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/machinery-labor.md#Machinery wear`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_machinery_status` exposes condition, hours, resale, full basis and sale quote. |
| 2. Condition scaling | [stage-2-condition-scaling.md](stage-2-condition-scaling.md) | Helpers live at settlement; mismatch on condition write. |
| 3. Book value | [stage-3-book-value.md](stage-3-book-value.md) | `resaleValueCents` is the scored live field; book debit uses `machineBookValueCents`. |
| 4. Work-order binding | [stage-4-work-order-binding.md](stage-4-work-order-binding.md) | `MACHINE_IN_USE` blocks bound machines explicitly. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | Engine quote authoritative; caller price silently ignored. |
| 6. Gain/loss posting | [stage-6-gain-loss-posting.md](stage-6-gain-loss-posting.md) | Balanced cash/equipment/gain/loss entries, seed-1 probe. |
| 7. NAV reflection | [stage-7-nav-reflection.md](stage-7-nav-reflection.md) | Machine removed and cash posted; repair NAV basis bug. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-03. |

## Cross-cutting source facts

- `sell_machine` handler: `tools/registry/machinery.ts:1502-1637`; quote at `:1555` (`machineSaleQuoteCents`), settlement at `:1556`, book/gain/loss at `:1558-1601`, engine removal at `:1613-1615`.
- `engine/equipment-acquisition.ts#sellMachine` at `:83-104` removes the asset and credits cash only when `cashAlreadyPosted !== true`.
- `engine/machinery.ts`: `fullConditionValueCents:395`, `resaleValueAtCondition:400`, `withRecomputedResale:453`, `realisticResaleValueCents:477`, `machineSaleQuoteCents:1511`, `machineBookValueCents:1524`, `repairMachine` condition write at `:366`, `repairValueGainCents:896`.
- `MACHINE_IN_USE` emitted at `tools/registry/machinery.ts:1380,1549` and `machinery-auction.ts:51,160,415`; registered in `tools/tool-codes.ts:329`.
- `collectRawSums` machinery bucket: `engine/scoring.ts:549-552` sums `machine.resaleValueCents`.

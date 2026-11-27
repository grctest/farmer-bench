# Verification — maintenance-shop farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; reference-year statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency, seed threading | Pass | `src/farmbench/runner/dispatcher.ts:832,915,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Shop tool names registered once | Pass | `tools/registry/{shop,machinery,machinery-repair,machinery-logistics}.ts` |
| Parts authority, integer qty, lead days, caps, cash gates | Pass | `src/farmbench/engine/shop.ts:124-182` |
| Maintenance countdown exposed | Pass | `src/farmbench/engine/shop.ts:196-214` |
| Night service / wear / breakdown loop has live caller | Pass | `src/farmbench/engine/machinery-system.ts:217`; `machinery.ts:266,340,578,923` |
| Resale recomputation has limited caller; event damage bypasses it | Fail (defect) | `machinery.ts:453`; `machinery-configure.ts:558`; `events.ts:507` |
| Upkeep debt hidden in standard ruleset | Fail (defect) | `tools/registry/finance.ts:660-715` |
| Shop bay hours fixed | Fail (defect) | `engine/shop.ts:35` |
| Shop counterfactual lane | Fail | `lifecycle-drivers-environmental.ts:1589` |

## Symbol status (stale / absent — recorded as findings)

| Prompt-cited symbol | Current status |
|---|---|
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | **Absent**. Current: `dealerRepairQuoteCents` (machinery.ts:875), `machineSaleQuoteCents` (:1511) |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | **Absent**. `realism_v1` deferral math in `machinery.ts#machineryNeglectUpliftWithLedger:1743` |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | **Absent**. Lay-up notice present as `MACHINE_LAY_UP_NOTICE` at `machinery-system.ts:1458` |
| `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown`, `#machineGrounded` | Present at :266, :340, :578 (prompt path correct) |
| `src/farmbench/engine/shop.ts#DEFAULT_SHOP_BAY_HOURS` | Present at :35 |

## Limitations

- A source-only audit can establish a stale resale basis or hidden debt; it cannot establish that a dispatcher run reaches terminal state profitably.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.

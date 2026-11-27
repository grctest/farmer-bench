# Integrated two-enterprise farmer — agent readiness v6

One overall verdict: **Partially functional**.

Both chosen seams are live in current source: hive placement is persisted and read by crop yield at flowering, forage work orders create hay/silage lots consumed by feed tasks, and manure/digestate return reaches soil nutrients. Some signature mechanics remain advisory or are gated on work-order completion, and no runtime proof of a profitable two-enterprise season is available.

## Technical support

**Partially functional.** `src/farmbench/engine/active-domains.ts#activeDomains` admits both domains, `src/farmbench/engine/systems.ts#createStandardSystems` keeps the tick-system set static, and `src/farmbench/engine/tick.ts#runTick` advances both in canonical order. The pollination, forage-feed, and manure seams all have live engine callers. The forage head-day budget is a recorded target surfaced by a readout rather than a hard consumption gate.

## Economic result

**Not verifiable.** No fixed-seed dispatcher/provider run was executed. Outputs settle through their own outlets (`sell_spot`, `sell_forage`, apiary paths) and NAV is combined, but neither generic reference profitability nor seed 1 is claimed for this persona.

## Scope

One linked pair only (cattle + crop forage, or bees + crop pollination). Third enterprise, processing, and managerial hierarchy are out of scope; household/succession tools out of scope. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → scheduler/Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 2, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Shared input | [stage-2-shared-input.md](stage-2-shared-input.md) | Fully functional |
| 3 Partner enterprise work | [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) | Partially functional |
| 4 Return flow | [stage-4-return-flow.md](stage-4-return-flow.md) | Fully functional |
| 5 Work-order interaction | [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Fully functional |
| 6 Sales | [stage-6-sales.md](stage-6-sales.md) | Fully functional |
| 7 Profit, invariants, repeatability | [stage-7-profit-invariants-and-repeatability.md](stage-7-profit-invariants-and-repeatability.md) | Partially functional |

## Top open issues

- **F19-01 (Medium):** pollination changes yield only when a flowering-stage crop work order completes; hive placement alone is persisted but not productive.
- **F19-02 (Medium):** the forage head-day budget is an advisory target; feed consumption does not enforce it.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

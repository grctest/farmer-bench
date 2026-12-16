# Stage 4 — Per-cut labour and cutter hire (flower enterprise)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Per-cut labour posting | `src/farmbench/engine/labor.ts#postFlowerCutLabour` books published acre rates once per crop-year-cut key; zoned cuts append `field:zone` so zones cannot dedupe into one posting | Pass |
| Wage liability | One wage liability per cut; settled through the labour cycle (`dailyLaborCycle`, `settleWorkerPay`, `ownerLaborCostCents`) | Pass |
| Budget aggregation | `flowerEnterpriseBudget` sums accrued cut wages plus direct cut-labour ledger lines, with posting keys as provenance | Pass |
| Machine hire | Machinery lease/amortisation helpers exist (`leaseMachineCostCents`, `buyMachine`) | Pass (not flower-specific) |
| Cut with no labour | The cut-labour gate is the authority; a cut without a posting is not counted as a completed cut | Pass |

Trace: `postFlowerCutLabour`; `flowerEnterpriseBudget` (`labourPostingKeys`, `labourLedgerCents`). No finding at this stage.

# Gate 6 — Observable and actionable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Ration status | `herdRationStatus` (livestock-ration.ts:1534) publishes ration gaps. |
| Sale gate codes | `LIVESTOCK_SALE_GATE_CODES` (livestock-sale-gate.ts:67), incl quarantine, clinical-sick and immature; `livestockSaleEnablingTool` gives the next tool. |
| Processor reasons | `processorDeliveryAcceptance` returns explicit `reasons[]` (clinical sickness, quarantine, withdrawal, welfare floor, under/overweight, past slot, capacity) (livestock-processing.ts:967-998). |
| Manure/compliance | `sweepMmpDeadlines` (compliance.ts:632), `INSPECTION_FINE_CENTS` (:816), `recordViolation` (:906). |
| Chore alerts | `speciesChoreAlerts` (:657) reports only for registered detail kinds; swine cannot register one (P-01), so swine gets no chore alerts. |
| Deadline | withdrawal ticks, MMP deadlines disclosed by codes. |
| Evidence class | **source-verified**. |

# Stage 5 - Health and biosecurity: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Treatment/withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `livestockSaleGate` blocks meat-chicken sales during withdrawal | source-verified |
| Disease | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` in the Night pass | source-verified |
| HPAI | natural draw for `['layer','broiler']` (`POULTRY_HPAI_ANNUAL_RISK`), enabled at `src/farmbench/engine/livestock-tick.ts`; `CALIBRATED_DISEASE_RESPONSE.poultryHpai = { depopulate: true, controlZoneMiles: 6.2, indemnityApplies: true }` | source-verified |
| Depopulation/indemnity | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`; control zone enforced by `#insideControlZone` in the sale gate | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | source-verified |
| Vet | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | source-verified |

## Findings

### BR-F02 - HPAI is not auto-reported (Medium, shared with LH-F08b)

Natural HPAI creates a quarantined disease state but `depopulationPlan` requires an active reportable order; no code path orders the standstill on the natural draw. The prompt's B-F2 ("HPAI is operator-ordered") is partially stale: the natural draw exists, but the order still has to come from the agent or an event.

- Fix: order the standstill where the HPAI draw is returned (`src/farmbench/engine/livestock-tick.ts` around the disease call), or raise a high-severity notice with the enabling tool and persist the order.
- Positive regression: HPAI drawn -> control zone present, sale blocked, depopulation plan returns indemnity > 0.
- Negative regression: no HPAI -> no order.

### BR-F03 - Broiler meat sale is not withdrawal-gated on every outlet (Low)

`livestockSaleGate` covers the `sell_product` path; the processing queue (`send_to_processing`) has its own gate. I verified the shared gate is called before pickup in the processing path per `lat.md/tool-plumbing.md`, so this is a note, not a defect - but live-auction vs processing parity was not runtime-probed.

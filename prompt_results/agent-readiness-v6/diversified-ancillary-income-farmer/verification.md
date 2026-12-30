# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus fixed-seed public-dispatcher probes on seed `1`.

## Fixed-seed dispatcher probes (seed `1`)

All probes are in-memory via `createRun({seed:'1'})` → `createSession` → `invokeTool` (public dispatcher), no live model provider, no `bun test`. Run commands:

```
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-orientation.ts
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-agritourism.ts
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-field-to-energy.ts
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-biogas.ts
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-ancillary.ts
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-nav-repeatability.ts
```

Result summary:

| Probe | Key observed results |
|---|---|
| orientation | Opening state confirmed (cash 10,000,000 c, line 5,000,000 c, F-001 40 ac, 60 head); all 17 diversification/power/ancillary/exit tools available; `get_enterprise_status` economy/digester gate; `get_profit_levers` names the tools |
| agritourism | day 1 `OUT_OF_SEASON`; split 15 + 10 heads both `OK` with no policy (F18-02); same-phase cap exhaustion `HARNESS_ERROR` (F18-09); 25 heads without policy `INSURANCE_REQUIRED`; 24-head `harvest_dinner` `CAPACITY_EXCEEDED` (F18-07); afternoon cap 7,200 + 1,800 then `HARNESS_ERROR` |
| field-to-energy | 10-acre solar `OK` (9,000,000 c, 900,000 c payable, `navDelta -3,300,000`); `FIELD_IS_ENERGY_SITE`; day 95 `NOT_DUE`; day 365 `OK` (519,648 c, 64,956 kWh); export success then alias `NOTHING_TO_SETTLE`; repeat `ALREADY_SETTLED`; staged wind 5 ac then planting still `FIELD_IS_ENERGY_SITE` (F18-03); retire `OK` then `NOT_FOUND`; lien `SALE_REQUIRES_LIEN_RELEASE` |
| biogas | 60-head `SCALE_NOT_MET`; 100-head build `OK` (2,000,000 c, 200,000 c decommission, NAV delta 0); same-day settlement `OK` (1,000,000 c flat, 1,000 kg digestate) (F18-04); repeat `ALREADY_SETTLED`; digestate apply 40 kg / 3 kg-N/ha; same-day `ALREADY_APPLIED`; retire leaves digestate (`PRECONDITION_FAILED` apply; `VALIDATION_ERROR` sell) (F18-06) |
| ancillary | offer `OK`; custom work without harvest WO → `NO_WORK_EVIDENCE`; wage path 6,000 c then safe `recordedCents 0`; after 7.92 h agritourism an afternoon 4 h call paid 4,000 c while `workedHoursToday` stayed 7.92 (F18-05); 12 h `OK`, 13 h `CAPACITY_EXCEEDED` |
| nav/repeatability | holding/forced NAV before/after conversion; obligations +900,000; second-year energy settlement `OK` (591,848 c); `end_phase` day 365 → year 1 day 1 with energy site intact |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |
| `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` | yes | yes | yes | 4 |
| `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` | yes | yes | yes | 11 |
| `src/farmbench/engine/non-crop-insurance.ts#policyActive` | yes | yes | yes | 23 |
| `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | 7 |
| `src/farmbench/engine/power-system.ts#settlePowerExport` | yes | yes | yes | 6 |
| `src/farmbench/engine/power-system.ts#powerExportQuoteCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/diversified-enterprises.ts#buildDigester` | yes | yes | yes | 4 |
| `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | yes | 19 |
| `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` | yes | yes | yes | 7 |
| `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | yes | yes | yes | 3 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | yes | yes | yes | 10 |
| `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |
| `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG` | yes | yes | yes | 2 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | 6 |
| `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` | yes | yes | yes | 55 |
| `src/farmbench/engine/power-system.ts#creditPowerExportMeter` | yes | yes | yes | 4 |
| `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` | yes | yes | yes | 14 |
| `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/ancillary-income.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/land-enterprises.ts` — present
- `src/farmbench/engine/non-crop-insurance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/diversification.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Summary

- Anchors checked: 39
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Fixed-seed dispatcher probes executed: 6 (seed `1`, in-memory, no live model provider)
- New finding from probes: F18-09 (Critical, agritourism cap-exhaustion `HARNESS_ERROR`)
- Source, test, catalog, configuration and `lat.md/` files modified: none


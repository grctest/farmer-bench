# Verification — cow farmer (source-only)

## Method

Manual source audit only (read/glob/grep + lat tools). No shell, tests, lint, or runtime probes; nothing outside `prompt_results/agent-readiness-v6/cow-farmer/` modified. Claims labelled source-verified / committed-artifact / historical. The prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` do not exist in `lat.md/` (shared drift; intent reconstructed from the remaining 58 top-level lat files + README/CHANGELOG).

## Symbol reality check (prompt §4 — all present with live callers unless noted)

`dailyMilkKg` ✓ (`dairy-operations.ts:152`, tick via `productUnitsPerHead`), `dairyTankTick` ✓ (`:474`, caller `livestock-tick.ts:1498`), `shouldDryOff` ✓ (`:949`), `milkComponentPricing` ✓ (`:1153`, collect+sale), `CALIBRATED_DAIRY` ✓, `woodLactationYieldLbPerDay` ✓, `dairyDryOffDue` ✓, `headWeightedTankTempC` ✓ (`:352`, via `bulkTankObservation:372`), `advanceGestation` ✓, `advanceHerdGestation` ✓ (Night caller `livestock-tick.ts:775`), `advanceReproductionNight` ✓ (caller `labor-system.ts:830` in `runNightDomainPasses`), `runHealthDiagnostic` ✓, `manageLivestockHusbandry` ✓, `createLaborSystem` ✓ (owner-only Night too, `labor-system.ts:922-951`), `evaluateRation` ✓, `rationSwitchPenalty` ✓ (caller `livestock-husbandry.ts:373`), `weightAtAgeKg` ✓, `reserveCoverageDays`/`dailyMortality` ✓, `applyForageWorkOrderCompletion` ✓ (caller `crop-operations.ts:1556`), `manureManagementStatus`/`mmpCadenceStatus` ✓, `manureSetbackCheck`/`manureWinterSpreadAssessment` ✓ (callers in manure tool/storage), `advanceManureStorageNight` ✓ (caller `finance-system.ts:200`), `manureToolEntries`/`manureStorageToolEntries` ✓, `assertManureApplicationRecords` ✓ (`invariants.ts:577`), `sellLivestockProduct`/`manageLivestockDepth`/`marketsToolEntries`/`livestockSaleGate` ✓, `buildObservation`/`assertStateInvariants`/`postLedgerEntry`/`scoreFarmRun` ✓, `thiConceptionPenalty` ✓, `gestationLossProbability` ✓, `procedureAdjustedSaleCents` ✓. **Dead exception:** `dairyBootstrapPath` — no live caller, phantom `collect_products` (COW-V6-07).

## Historical IDs re-verified

| ID | Status |
|---|---|
| COW-01 (no cattle-only margin) | **Still open** → COW-V6-01 |
| COW-02 (dairy-status discovery) | Resolved in source: `manage_dairy get_dairy_status` (`animal-care.ts:2134`) + guide prerequisites (`livestock.ts:66-76`) |
| COW-03 (manure readiness observation) | Resolved: `manureReadinessObservation` (`observe.ts:2857`) |
| COW-04 (MMP disclosure / enforcement) | Disclosure resolved (`syntheticNmpThresholdEnforcementStatus` published in status); **enforcement-disabled half still open** → COW-V6-02 (plus 500 AU unreachable at cattle scale) |

## Gate summary

Exposed ✓ · Reachable Partial (COW-V6-03 parlor default, COW-V6-06 detail) · Executed ✓ (Night callers live incl. owner-only) · Effective Partial (COW-V6-04 herd-level breeding, COW-V6-05 staged purchases) · Observable ✓ mostly (COW-V6-07 dead helper has no agent surface) · Settled ✓ in source · Repeatable/economical Not verifiable.

## Not verified

Any dispatcher runtime success; 365-day terminal reachability for a cattle-only agent; realised milk/beef prices; parlor lease economics in practice. Proposed regressions are designs, not results.

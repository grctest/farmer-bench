# Verification — breeding and genetics farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; generic reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Livestock-only availability gate | Pass | `registry.ts#availableToolsForState:701-732` |
| Ledger-derived candidates isolate caller overrides | Pass (BG-15 closed) | `livestock-genetics.ts#ledgerBreedingCandidates:553` |
| Donor genotype stamped on ET pregnancy | Pass (BG-07 closed) | `advanced-reproduction.ts#donorGeneticsStamp:288` |
| Breeding/Night gestation caller | Pass | `livestock-breeding.ts#advanceHerdGestation:233` |
| All-outlet sale gate | Pass | `livestock-sale-gate.ts#livestockSaleGate:274` |
| Ledger cap and paging | Pass | `livestock-cohorts.ts:72,878`; `registry-livestock-depth.ts:700-751` |
| Timed-AI alert enabling tool | Fail (BG-16) | `advanced-reproduction.ts:431-466` |
| Genetics NAV bucket / lane | Fail (BG-14) | `scoring.ts#scoreFarmRun`; `lifecycle-drivers-environmental.ts:1589` |

## Symbol status

All section-4 named symbols were found in current source except `sellLivestock` (BG-17). In particular `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `pedigreeInbreedingPct`, `breedingReady`, `advanceHerdGestation`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `conceptionProbability`, `resolveCalvingGenetics`, `geneticsBookValueAdjustment`, `appendGeneticsRecord`, `GENETICS_LEDGER_CAP`, `expressEpd`, `saleGateForHerd`, `livestockSaleGate`, `arrivalStandstill`, `defaultCullPriceCentsPerHead`, `sellLivestockProduct`, `advancedReproductionAlerts`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` all resolve.

## Limitations

- A source-only audit can prove a scoring bucket is absent; it cannot prove a within-season genetic gain settles profitably.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.

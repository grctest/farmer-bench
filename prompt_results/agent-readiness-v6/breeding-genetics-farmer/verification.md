# Verification — breeding genetics (47)

Method: manual source trace (read/grep/lat_locate). No shell/tests/providers.
Runtime **not re-probed**; horizon impossibilities are source-derived
arithmetic (450d proxy + 283d gestation > 365d), labelled as such.

## Trace chain verified

TOOL_REGISTRY / availableToolsForState (livestock-only set includes
schedule_sync_protocol, transfer_embryo — registry.ts:732–742) →
validate/normalize + invokeToolCore (dispatcher.ts:1362,1601) →
manageLivestock layers (husbandry/depth/followups) →
engine breed/gestation (livestock-breeding.ts) → Night
(livestock-tick.ts:775 gestation; labor-system.ts:830 reproduction) →
calving detail (livestock-detail-tick.ts:416) → genetics ledger
(appendGeneticsRecord) → observation (get_genetics/buildObservation) →
ledger (AI/sync/ET vet fees; auction cash) → scoring (herd valueCents)
→ invariants (assertGenetics, invariants-advanced-systems.ts:852).

## Symbol existence (prompt §4)

All found: genetics.ts#selectMatings:298, #selectionIndex:238,
#inbreedingCoefficient:259, #pedigreeInbreedingPct:467,
#resolveCalvingGenetics:506, #geneticsBookValueAdjustment:725,
#ledgerBreedingCandidates:554 (returned as pure fn, used depth.ts:880);
breeding.ts#breedingReady:50, #advanceHerdGestation:239,
#defaultCullPriceCentsPerHead:146, #gestationLossProbability:342,
#thiConceptionPenalty:329; cohorts.ts#GENETICS_LEDGER_CAP:75,
#ensureIndividuals:232, #expressEpd:996, #appendGeneticsRecord:968,
#saleGateForHerd (in cohorts, name-verified via sale-gate import);
advanced-reproduction.ts#scheduleSyncProtocol:158,
#advanceReproductionNight:227, #transferEmbryo:334,
#advancedReproductionAlerts:451; sale-gate.ts#livestockSaleGate (exported,
consumed depth.ts:277,504); husbandry.ts#arrivalStandstill (import-verified).
**Dead:** writeHerdCalvingGenetics (cohorts.ts:1381) — definition only,
grep found no call site (BG-C).

## Caller checks

- advanceHerdGestation ← livestock-tick.ts:775 only ✓
- advanceReproductionNight ← labor-system.ts:830 ✓
- geneticsBookValueAdjustment ← depth.ts:160,319 only (auction) — BG-G ✓
- sireEpdHerdProjection ← livestock-tick.ts:1690, observe-alerts.ts:3154 ✓
- embryoDonorGenetics readers ← cohorts.ts:1392 (dead fn) only — BG-C ✓

## Docs read

Prompt §1 list selective: livestock-systems.md (Genetics :9–17, Disease
:19–49, Advanced reproduction :173–181, Herd-work :193+), livestock.md
(detail levels context), tool-catalog/tool-plumbing (livestock sections),
README.md, CHANGELOG.md Unreleased. lat locate returned no matches;
direct reads used. agent-readiness/remediation/code-quality lat files named
in prompt §1 are absent under lat.md/ in this checkout (recorded in 46
verification; same checkout).

## Not verified

- Runtime conception/birth outcomes; pregnancy_check handler body depth
  (name/import-verified only); sellLivestock full body (pricing fn verified);
  send_to_processing settlement body beyond gate call.
- Historical BG-17 "correct public sale surface" — current sell/auction/
  processor surfaces traced directly instead.

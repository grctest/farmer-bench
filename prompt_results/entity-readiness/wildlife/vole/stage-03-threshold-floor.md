# Stage 3 — Economic threshold floor

Verdict: **fully functional** for the floor gate; **partially functional** for the
reported economics (finding WLD-VOL-02, Low). The floor is live in the damage path
and in the install guard; the magnitude it prices is the 0.18 cap rather than an
expected seasonal loss.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| `economicThresholdPressure` is the single formula authority | `src/farmbench/engine/pests.ts#economicThresholdPressure` (1124–1160): `preventable = cropValue*maxYieldLossPct*efficacy`; threshold = `clamp(cost/preventable, 0..1)`, returning 1 when `preventable <= 0` | source-verified | Pass |
| Vole threshold derived by the species authority | `wildlife.ts#economicThresholdForSpecies` (320–337) calls `economicThresholdPressure` with the cheapest targeting control (`#cheapestControlForSpecies`, 463–480) | source-verified | Pass |
| `vole` numbers (source arithmetic) | cheapest targeting control = `rodent_control` (1,400¢/ac, efficacy 0.62). `maxYieldLossPct = min(0.18, 0.05*120)=0.18`. `preventable = 100000*0.18*0.62 = 11,160¢/ac`. Threshold = `1400/11160 = 0.125449…` (unrounded in `economicThresholdPressure`; rounded to `0.125` by `wildlifeTreatmentDecision.economicThreshold` at line 390 for display) | source-verified | Pass |
| Below-threshold pressure does not damage the field | `wildlife.ts#wildlifeFieldFactor` lines 522–523: `pressureFloor = economicThresholdForSpecies(id); if (speciesPressure < pressureFloor) continue;` | source-verified | Pass |
| Below-threshold observation does not silently command a purchase | `registry/wildlife.ts#install_wildlife_control.invoke` passes `requireEconomicPayback: input['advisoryOnly'] !== true` (default true, line 160); `wildlife.ts#installWildlifeControl` lines 703–705 refuse with `BELOW_ECONOMIC_THRESHOLD` before any ledger write | source-verified | Pass |
| Acre-scaled decision totals exist | `wildlife.ts#wildlifeTreatmentDecision` lines 343–402 returns `preventableLossCents`, `netBenefitCents` when `acres` is finite/positive (387–400) | source-verified | Pass |
| Threshold published to agents | `observe.ts` lines 641–651 publishes per-species `economicThreshold`; `get_wildlife_status` returns `economicThreshold` per control (`registry/wildlife.ts` 233–248, 259–278) | source-verified | Pass |
| Reported loss uses the cap, not expected seasonal pressure | `economicThresholdForSpecies` line 330–333 uses `min(MAX_WILDLIFE_DAMAGE_SHARE, damagePerAnimalDay*exposureDays)` = 0.18 for `vole`; `wildlifeTreatmentDecision` lines 364–375 also clamp at 0.18. At any pressure ≥ 0.125 the clamp binds, so `preventableLossCentsPerAcre` is a constant 11,160¢ regardless of the observed pressure | source-verified | **Finding WLD-VOL-02 (Low)** |

## Complete trace

- **Public tool/action and exact schema:** `install_wildlife_control` with
  `advisoryOnly?: boolean` (default false ⇒ payback enforced); `get_wildlife_status`
  (read-only) publishes `economicThreshold`, `netBenefitCentsPerAcre`,
  `preventableLossCents`, `netBenefitCents`.
- **Registration and availability predicate:** order 91.2 (`M/A/E`, domain
  `field_work`) and 91.3 (`'*'`, readOnly). No required-alternative group is declared
  for either; a missing control id fails in-handler as `UNKNOWN_PRODUCT`
  (specific, non-destructive).
- **Handler:** `registry/wildlife.ts#install_wildlife_control.invoke` (lines 147–177);
  decision built in `wildlife.ts#installWildlifeControl` (696–705).
- **Engine mutation:** none when the guard fails (returns before `postLedgerEntry`,
  line 715). On success, cost posted and control stored.
- **Scheduler/Night caller:** the floor is re-evaluated every agronomy tick inside
  `wildlifeFieldFactor`, not by a work order.
- **Persisted state and invariants:** decision figures are returned in tool `data`,
  not persisted as state; `field.wildlife.controls` is the only persisted decision
  artifact. Captured by `invariants-extra.ts` cap checks.
- **Observation/alert:** the threshold is disclosed on the per-species catalogue and
  in `get_wildlife_status` recommendations; `wildlifeAlerts` uses a fixed observed
  pressure floor of `0.3` for alerting (distinct from the economic floor).
- **Ledger/NAV settlement:** none below threshold; above threshold the control debit
  posts to `crop_protection`/`cash` (see stage 5).
- **Exact source symbols:** `economicThresholdPressure` (`pests.ts`),
  `economicThresholdForSpecies`, `wildlifeExposureDaysForSpecies`,
  `cheapestControlForSpecies`, `wildlifeTreatmentDecision`,
  `MAX_WILDLIFE_DAMAGE_SHARE`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE`,
  `requireEconomicPayback`, `BELOW_ECONOMIC_THRESHOLD`.
- **Evidence class:** **source-verified** (expected-loss magnitude caveat is a
  source-level finding; no runtime probe).

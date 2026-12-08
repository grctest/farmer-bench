# Findings and fixes - potato PVY / blackleg (provisional)

Severity counts: Critical 0, High 0, Medium 2, Low 2. All findings are
**source-verified** in current code with the fixed setup (seed 42, current
ruleset, standard diversified farm, 365 days); runtime was not re-probed.

---

## P-01 - Provisional potato diseases have no persisted pressure or loss channel

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:442-472` (profiles),
  `src/farmbench/engine/pests.ts:544-546` (`profileForCropState` excludes
  provisional), `src/farmbench/engine/crop-completion-harvest.ts:980-1003`
  (potato settlement uses blight only), `src/farmbench/engine/agronomy.ts:1485-1514`
  (blight-only potato quality channel).
- **Why it matters:** the two profiles publish degree-day thresholds,
  efficacies and max-loss shares, but no persisted pressure, grade or yield
  effect is ever attributed to them. An agent that scouts and treats them
  cannot observe or bank any result. The source comment at
  `pests.ts:437-441` admits the missing channel, so this is an honest gap, not
  hidden state - hence Medium rather than High.
- **Exact fix:** either (a) add a per-profile persisted pressure map (e.g.
  `cropQuality.pestPressures: Record<profileId, number>`) written from
  `crop-zones#cropWeatherStress`/`agronomy#pestPressureComponents` with
  `includeProvisional` for potato, and consume it in
  `crop-completion-harvest.ts` potato branch alongside blight; or (b) remove
  `maxYieldLossPct`/`treatmentEfficacy`/`treatmentCostCentsPerAcre` from
  provisional entries and mark them explicitly advisory-only in the tool
  catalog so no agent can infer a settlement that does not exist.
- **Positive regression scenario:** plant potato, force high leaf wetness and
  GDD at `emergence`, scout, spray a labelled fungicide, harvest; assert the lot
  carries a PVY/blackleg-attributed quality loss when untreated and a smaller
  loss when treated.
- **Negative regression scenario:** same run with `potato_late_blight` absent
  from the catalog; assert PVY/blackleg settlement still resolves a profile and
  does not throw or silently book blight economics.
- **Re-verified (enhancement pass):** `src/farmbench/engine/pests.ts:442-472`
  (profiles), `:544-546` (provisional exclusion),
  `src/farmbench/engine/crop-completion-harvest.ts:980-1003` (potato branch sets
  `diseasePressure = blightPressure`) and
  `src/farmbench/engine/agronomy.ts:1485-1514` (blight-only quality channel)
  are unchanged. Scope note: `src/farmbench/engine/crop-zones.ts:1629-1638`
  selects the infection profile without `includeProvisional`, so at
  `emergence` - where late blight is stage-gated out - potato resolves to *no*
  disease profile and `infectionPressure` stays 0 even though PVY/blackleg are
  the only active potato disease profiles. (source-verified)

---

## P-02 - Published treatment cost is never charged from state

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:770-812`
  (`weedCompletionCharges` skips every `order.operation !== 'weed'`),
  `src/farmbench/engine/pests.ts:304-312` (`pestTreatmentChargeCents`).
- **Why it matters:** the 3,800¢/3,200¢ per acre figures are presented as
  treatment cost, but a potato fungicide pass is an `operation: 'spray'` order,
  so the profile cost is never debited. Only the purchased product inventory is
  consumed, and that price is unrelated to the profile constant. An agent
  budgeting from scouting advice will be wrong.
- **Exact fix:** in the spray completion settlement, resolve the settled pest
  profile for the field and charge `pestTreatmentChargeCents(profile, acres)`
  once per completed order (dedupe by order id), or delete the cost field from
  advisory-only profiles and report only product cost.
- **Positive regression scenario:** complete one potato spray with a settled
  provisional profile; assert exactly one ledger debit of
  `3_800 * acres` (or `3_200` for blackleg) tagged with the order id.
- **Negative regression scenario:** replay settlement twice for the same order;
  assert no second debit (idempotent), and assert a weed order still charges the
  weed-ladder price, not the disease profile price.
- **Re-verified (enhancement pass):** `src/farmbench/engine/agronomy.ts:770-812`
  still iterates only `order.operation === 'weed'` (`:776`); the completed spray
  path never reaches `pestTreatmentChargeCents`
  (`src/farmbench/engine/pests.ts:304-312`). The weed settlement (`agronomy.ts:788-808`)
  now prices a settled profile for weed orders, but a `spray` order stays
  uncharged. (source-verified)
- **Improved fix:** the original fix risks a double charge. The spray already
  consumes purchased product inventory, while `treatmentCostCentsPerAcre` is
  documented as "Product + application cost per acre" (`pests.ts:335-336`).
  Charge only the application share, or charge the profile cost and stop
  pricing the product separately. Reuse the existing order-id dedupe
  (`weedChargeOrderTag`/`ledgerRecordsWeedOrder`, `agronomy.ts:734-746`)
  instead of a second private memo. This collides with W-02 (`waterhemp`) and
  SA-L4 (`soybean-aphid`): one shared `resolveTreatmentCharge(profile, order)`
  should serve the weed, spray and advisory paths.

---

## P-03 (Low; scope corrected) - Threshold alerts exclude provisional profiles while forecast alerts include them

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:667-677`
  (`pestObservationAlerts` omits `includeProvisional`),
  `src/farmbench/engine/observe-alerts.ts:1916-1943` (forecast iterates all
  profiles).
- **Why it matters:** the same disease can appear in a next-day forecast alert
  but never in an economic-threshold alert, so the agent-facing signal is
  inconsistent and the spray gate (which uses non-provisional selection) cannot
  be satisfied from a PVY/blackleg read.
- **Exact fix:** pass one explicit policy to both surfaces - either
  `includeProvisional: true` for potato advisory alerts, or filter provisional
  profiles out of the forecast loop - and label the alert `advisoryOnly` when
  no settlement exists.
- **Positive regression scenario:** seed a potato scouting history with a
  high PVY pressure; assert the threshold alert and the forecast alert either
  both fire or both stay silent, and that any alert names `spray_field`.
- **Negative regression scenario:** a non-potato field with no provisional
  profile; assert no provisional alert is emitted and the existing late-blight
  alert is unchanged.
- **Correction (enhancement pass):** the sentence "the spray gate (which uses
  non-provisional selection) cannot be satisfied from a PVY/blackleg read" is
  wrong. `src/farmbench/tools/registry/field-work-resistance.ts:84` and `:154`
  resolve the crop profile through `pestProfileForCrop`, which passes
  `includeProvisional: true`
  (`src/farmbench/tools/registry/field-work-advisory.ts:109-112`), and
  `matchingScout` (`field-work-resistance.ts:128-147`) matches the recorded
  profile's guild. A PVY/blackleg disease scout can therefore satisfy a
  fungicide spray gate. The alert inconsistency itself stands:
  `pestObservationAlerts` omits `includeProvisional` (`pests.ts:667-677`) while
  the forecast iterates all profiles (`observe-alerts.ts:1916-1943`). The paid
  scout also selects provisional profiles (`info-economy.ts:692-695`).
  (source-verified)

---

## P-04 - Stale prompt/source references and over-broad "advisory-only" claim

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** prompt cites `pests.ts:184-188`; current explanatory
  comment is `pests.ts:437-441`. `pestDegreeDayPressure` is claimed to have no
  production callers, but it is called at `observe-alerts.ts:1930` and
  `field-work-advisory.ts:232`.
- **Why it matters:** an auditor following the stale reference lands on
  unrelated accumulator code, and the "no production callers" premise can lead
  to a false conclusion that the forecast alert is dead.
- **Exact fix:** update the prompt/source references to the current line
  numbers and reword to "advisory (non-settlement) callers" rather than "no
  production callers".
- **Positive regression scenario:** grep for `pestDegreeDayPressure`; assert
  the two advisory call sites are found and no settlement caller appears.
- **Negative regression scenario:** grep for `pestDailyGrowth` and
  `projectResistanceTrajectory`; assert no production caller appears, so the
  advisory-only classification still holds for those two.
- **Re-verified (enhancement pass):** the prompt still cites
  `pests.ts:184-188` (`prompts/plan-prompt/pest-07-potato-provisional-diseases.md:43`);
  the potato provisional comment is at `src/farmbench/engine/pests.ts:437-441`;
  `pestDegreeDayPressure` callers remain
  `src/farmbench/engine/observe-alerts.ts:1930` and
  `src/farmbench/tools/registry/field-work-advisory.ts:232`; `pestDailyGrowth`
  (`pests.ts:1062`) and `projectResistanceTrajectory` (`pests.ts:1192`) still
  have no production callers. (source-verified)

---

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| P-01 | Confirmed (scope evidence extended) | Medium |
| P-02 | Confirmed (fix improved) | Medium |
| P-03 | Corrected (spray-gate claim wrong; alert inconsistency stands) | Low |
| P-04 | Confirmed | Low |

Counts: **3 confirmed / 1 corrected / 0 invalidated / 0 new**. Every claim is
source-verified; runtime was not re-probed (fixed setup would be seed 42,
current ruleset, "standard diversified farm", 365 days). No citation was
invalidated by the refactors.

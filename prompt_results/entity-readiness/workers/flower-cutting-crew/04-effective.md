# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Cut actually produces bunches | `harvestToInventory` with `FLOWER_SALE_UNIT='bunch'`, grade and storage quality (`crop-completion.ts:1591-1612`); cut counter and stand reset persisted (`:1613-1644`) | source-verified |
| Bunch value is state-derived | `valueCentsPerUnit = crop.base_price.amount_cents * quality.valueFactor * bookedHoursFactor` (`crop-completion.ts:1581-1590`) — caller price/grade keys are not read | source-verified |
| Skill does NOT reach bunch value | `workerSkillFactor` (`workforce.ts:1190-1209`) is used for grain harvest (`crop-completion-harvest.ts:1379`) and milking/labour reads, but **not** in `applyFlowerHarvestCompletion` — FCC-02 | source-verified |
| Fatigue/recovery and PPE consequences are live at Night | `rollInjury` uses `safetyIncidentRate(certified, 0.0002, worker.fatigue, ppeFactor) * heatFactor` (`labor-system.ts:285-296`); `ppeStatus().factor` derives from `ppeHazardFactor` (`labour-compliance.ts:185-205`); `flowerCutPPEStocked` gates the cut (`labor.ts:288-295`) | source-verified |
| No-show/reliability effects are live on duty paths | `noShowProbFor` / `reliabilityScoreFor` (`task-assignments.ts:419-439`) drive `advanceStandingDuties`/`advanceSprayStandingDuties` (`workforce.ts:596-852`); the cut posting itself checks neither | source-verified |
| Cooler/capacity gates enforce at completion | `flowerCoolingGate` (`infrastructure-assets.ts`) blocks the whole-field cut (`crop-completion.ts:1459-1491`); zoned path uses the same authority | source-verified |
| Filings/PPE post real consequences | `fileLabourFiling` prices lateness, `advanceLabourComplianceNight` charges a once-per-year follow-up (`labour-compliance.ts:268,376`); `payrollPenaltyNight` posts an unfiled-obligation fine once per marker (`finance/payroll-night.ts:19-80`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field`/`activate_work_order` (production), `buy_ppe`, `file_labour_compliance`, `build_structure{structureKind:'flower_cooler'}`, `sell_direct`/`sell_spot` (bunch outlets).
- **Registration and availability predicate:** grade/cooler/no-show gates are enforced in engine helpers, not caller arguments; `flowerCoolingGate` returns `enablingTool: build_structure|repair_structure`.
- **Handler:** `applyFlowerHarvestCompletion` (crop-completion), `harvestZone`/zone-commit (crop-zone-commit.ts), Night domain passes (labor-system.ts).
- **Engine mutation:** bunch lot with grade + vase-life state, cut counter, `flowerCutLabour` posting, field history, worker fatigue/pay, PPE/filing seams.
- **Scheduler/Night caller:** `runScheduler` and `createLaborSystem`/`runNightDomainPasses` (labor-system.ts:520-559,1174); `advanceFlowerEnterpriseNight` publishes expiry/settlement notices.
- **Persisted state and invariants:** lot grade/quality and cut counter are persisted; scoring/history read persisted lot truth.
- **Observation/alert:** `flowerEnterpriseObservation` publishes margin, cull share and enabling tools (`observe.ts:2702`); `get_safety_status` publishes `heatFactor` (`registry/observe.ts:1475`).
- **Ledger/NAV settlement:** stage 6.
- **Exact source symbol / class:** `crop-completion.ts#applyFlowerHarvestCompletion`, `workforce.ts#workerSkillFactor`, `labor-system.ts#rollInjury`, `labour-compliance.ts#ppeHazardFactor` — **source-verified**.

## Assessment

**Partial.** The cut is real, graded, cooled and safe-relevant at Night, but two advertised levers do not bite: cutter skill never changes bunch value (FLC-02), and the synchronous cut performs no heat/injury roll (FLC-03) — safety is only a Night aggregate over the day's hours. No runtime probe was performed.

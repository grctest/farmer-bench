# Findings and fixes — barley

Severity: **Critical** (core-loop blocker, state corruption, harness crash,
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · **Medium** (partial mechanic,
hidden state, material agent friction) · **Low** (localized schema/document/
helper drift). Evidence class for every finding: `source-verified` unless noted.

## Ranked findings

| ID | Severity | Finding | Exact fix (file / symbol) | Positive regression | Negative regression |
|---|---|---|---|---|---|
| BAR-H1 | **High** | Elevator malting-premium bypass breaks sale-gate parity. `settle_elevator` pays the +150¢/bu malting premium on any barley lot whose grade is `malting` **or** `feed` whenever `maltingContractClaimStatus` passes on report protein, lot moisture and static report germination. It does not require the persisted grade to be `malting`, `cumulativeQuality >= 0.75`, or `holdingDays`/`overheated` germination decay, and applies even without a signed buyer, unlike `settle_specialty_contract` and `settledLotPriceCents`. A feed-graded or long-held lot can earn the premium at the elevator but not at spot/contract; an uncontracted lot can earn the full band despite the 0.8× fallback rule. | `src/farmbench/tools/registry/logistics.ts` around lines 1826–1864: require `lot.grade === 'malting'`; build `specsMet` from the same authority as `markets-specialty.ts#settle_specialty_contract:1455–1480` (call `maltingContractClaimStatus` with `holdingDays` from the lot's stored day and `overheated` from `heatDamageApplied`, and require `cumulativeDailyQuality >= 0.75`); then route the premium through `settledLotPriceCents` rather than overwriting `price` directly. Gate the premium on `contractSaleMode(...)=contract`. | A dried in-spec, correctly malting-graded contracted lot earns exactly +150¢/bu at elevator, specialty and spot-equivalent value; feed lot stays feed everywhere. | DON ≥50, germination <95 after holding, quality <0.75, or a `feed` grade pays feed/zero and returns `CROP_QUALITY_REFUSED` at every outlet; no cash minted on an uncontracted lot. |
| BAR-H2 | **High** | Documented 43 °C malting drying-air ceiling is dead. `grain-handling.json` barley `handling_notes` states "supplied maximum drying-air temperature is 43 C", but `maxDryingAirTempCForCrop` returns `MAX_DRYING_AIR_TEMP_C = 60` for every crop except `dry_bean` (35 °C). `cropHeatDamageShare`/`heatDamageShare` therefore charge zero heat damage for barley dried 43–60 °C, so a malting lot can be aggressively dried with no quality loss — an advertised practice constraint that never binds. | `src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop` (1908): resolve the per-crop ceiling from `catalog/data/grain-handling.json` (barley 43, dry_bean 35, generic 60) instead of hard-coding two branches; make `cropHeatDamageShare` (1956) and `planDryerBatch` (1157–1173) use it, and have `dryGrainLot` (788) stamp `heatDamageApplied` for barley so the dock persists at sale. | Barley dried at 45 °C shows `heatDamageShare > 0`, a heat-damage stamp and a reduced malting value; drying at ≤43 °C stays neutral. | Dry beans unchanged at 35 °C; a ≤43 °C barley batch keeps full grade and premium; a caller-supplied comfortable `dryingTempC` cannot bypass the ceiling. |
| BAR-H3 | **High** | Malting grade is fixed at harvest from field moisture with no post-drying recheck. `crop-completion-harvest.ts:992–997` calls `maltingBarleyQuality` with `moisturePct: harvestMoisturePct ?? 12` and stamps `grade` via `worstGrade`; `crop-quality.ts#grainGradeAfterDrying` only regrades `high moisture` → US No. 1/2/3, so a `feed` lot never returns to `malting` after `dryGrainLot` brings moisture into 12.5–13%. The documented drying/reconditioning recovery path to the premium does not exist at spot/contract. | `src/farmbench/engine/drying.ts#dryGrainLot` (788): after a moisture-removing batch, re-run `crop-quality.ts#maltingBarleyQuality` with the dried moisture plus persisted `proteinPct`, `germinationPct`, `cumulativeDailyQuality` and `donRiskPct`; if in spec and not DON-rejected, set `grade: 'malting'` and recompute `valueCentsPerUnit`/`settledValueFactor` once under a lot once-key. Keep DON rejection and a protein-over-band grade irreversible. | A lot harvested at 18% and dried to 12.5% with in-spec N can grade `malting` at spot and earn the premium. | A DON-tainted lot, a protein >12.5% lot, or germination <95 stays `feed`/`sample` after drying; a replay cannot regrade twice or compound the premium. |
| BAR-M1 | **Medium** | Malting germination is taken from the planted seed lot, not the harvested grain. `crop-completion-harvest.ts:973–977` sets `harvestGerminationPct = resolvedSeedGerminationPct(resolvedSeedLotForHarvest(...))` and stamps it on the lot (1420, 1498). A high-germination seed lot therefore guarantees ≥95% germination regardless of wet/heat/sprout damage at harvest; the only decay is `germinationDecayPctPer30Days` in `cropQualityRefusal` at sale. | `src/farmbench/engine/crop-completion-harvest.ts` around 973–997 and 1420/1498: derive the lot's germination from harvest conditions (`sproutDamagePct`, heading/harvest heat and wetness) with the seed-lot germination as an upper bound, and persist that value; keep `resolvedSeedGerminationPct` as the establishment input only. | A cool, dry harvest with good seed keeps germination ≥95 and malting eligibility. | A wet/hot harvest or sprout-damaged lot drops below 95 and grades `feed` at every outlet; the seed lot alone cannot force a malting pass. |
| BAR-M2 | **Medium** | No fixed-seed barley lifecycle lane; economic viability and the cash impact of BAR-H1/H2/H3 cannot be demonstrated. The 95 bu/ac × 450¢/bu catalog figure is a stale illustration. No dispatcher probe was authorised, so runtime behavior is explicitly not re-probed. | Add a fixed-seed (e.g. seed `3`) careful-vs-neglect barley lens in the scripted driver under `scripts/` + `docs/reference/`, metering N to the 9–12.5% band vs heavy early N, drydown vs wet harvest, cool/aerated vs hot bin, and malting vs feed sale; publish paired NAV/cash deltas with a profitable-seed check. No consumer code change required. | The careful arm realises the malting premium and clears seed/N/fuel/drying/freight/insurance cost; the published delta reconciles to the graded sale and ledger. | The over-N, wet-harvest or hot-bin arm loses the premium, books shrink/DON, and does not beat the feed-only baseline; no harness fault or cash mint. |
| BAR-L1 | **Low** | Plan/source malting-spec drift is not reconciled. Source authority is `crop-quality.ts#MALTING_PROTEIN_BAND_PCT = 9–12.5`; `plans/new_info.md:48` quotes protein 11.0–13.0% (reject >13.5% moisture), and inherited audit digests/`core_plans/_work/findings_index.jsonl` still say 11.5–13.5%. No shared authority or note reconciles them, inviting silent averaging. | `plans/new_info.md:48` — cite `MALTING_PROTEIN_BAND_PCT` (9–12.5%) and the ≤13.5% moisture / ≥95% germination / ≥0.75 quality gates; update `core_plans/_work/findings_index.jsonl` BAR-08 and `lat.md`-linked audit text to stop repeating 11.5–13.5%. Source constant stays the single authority. | One published band across plan, guide, contract and grading; `get_field_status` band matches the plan. | A 13% protein lot is still rejected to `feed` per the source band; no outlet averages the two specs. |
| BAR-L2 | **Low** | Localized helper drift: `timing-curves.ts#PLANTING_SLOPES.barley.optimalDay = 105` (Apr 15) sits outside the catalog optimum Mar 25–Apr 10; it is advisory-only and does not reach the agent-facing window or settlement (the calibrated `spring_grain` group is used), but it can drift a future caller. | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.barley.optimalDay` — set to the catalog optimum midpoint (day ~92) or add a `advisoryOnly` label consistent with `ADVISORY_LOSS_FACTOR_LABELS`; keep `CALIBRATED_PLANTING_WINDOWS.spring_grain` as the settlement authority. | `plantingWindowsForCrop` and `calibratedPlantingYieldFactor` quote one consistent optimum for barley. | A Mar 30 planting stays in the optimum window with no late penalty; a May 5 planting still takes the day-122 late tier. |

## Resolved since prior audit

These prior-folder leads were re-derived from current source and are **not**
open findings:

- **Prior BA-01** (fs25 seed rate overriding population). Resolved: the 265 L/ha
  fs25 value is excluded from `seed_rates`; both `registry-work-order-planting.ts:1764–1772`
  and `registry/observability.ts:1785–1790` label it advisory-only, and
  `seed-populations.ts#seedPopulationForCrop` loads the canonical 90 lb/ac.
- **Prior BA-02** (0.85 final-stand fraction not reaching yield). Resolved:
  `crop-completion.ts:1025–1026, 1058` applies `typical_final_stand_fraction`
  to `yieldPopulationFactor`; the canola-only code at 1047 is an advisory
  emergence target, not a second multiplier.
- **Water-stress helper advisory-only** (post-remediation note): resolved —
  `agronomy.ts#waterStressKyDiagnostics` is consumed by observation/view/tool
  paths; live yield stress is `yield.ts#WATER_STRESS_KY`/`etDeficitYieldFactor`.
- **Caller-controlled sale pricing**: resolved — `settledLotPriceCents` is the
  shared authority at ten call sites; caller price keys are echoed in
  `ignoredArgs` (BAR-H1 is a *gate-parity* defect at one outlet, not a caller
  price bypass).
- **Nitrogen-driven protein unwired**: resolved —
  `crop-nutrients.ts#barleyProteinPctFromNitrogen` feeds
  `maltingBarleyQuality` via `crop-completion-harvest.ts:980–997`.
- **MULCH_BONUS_CROPS / mulch bonus dead**: resolved — in `timing-curves.ts`
  and consumed at `crop-completion.ts:999`; `publishedTestWeightBandForCrop`
  is exported in `crop-quality.ts`.

## Historical-only leads (not re-reported as open)

- Malting moisture judged on field moisture — **confirmed open as BAR-H3**,
  re-derived from current source (not taken from the prior report).
- Malting germination from the planted seed lot — **confirmed open as BAR-M1**.
- 43 °C malting drying ceiling not enforced — **confirmed open as BAR-H2**.
- "No 11.5–13.5 band remains in source" (consequences report) — partly true:
  the band is absent from engine source but survives in plan/audit text
  (BAR-L1). No averaging was performed.

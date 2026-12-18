# Stage 7 — Profit

**Verdict: Partially functional (economics not demonstrated).**

The value chain is wired end to end: scouting and treatment costs post to the ledger; pest pressure reduces daily stand quality; harvest applies a pest value factor derived from the settled profile and catalog crop value and mints a graded lot; spot sale prices that lot from persisted state and posts cash; scoring sums inventory and growing crops into NAV. Two defects matter for a threshold-driven persona: the above-threshold `spray_field` alert prices the economic threshold at a flat 100,000¢/acre regardless of crop, so low-value crops receive unprofitable spray prompts; and no committed 365-day persona lane or counterfactual demonstrates that threshold discipline beats calendar spraying or no treatment.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Paid scouting posts a real cash cost | `scout_field_visit` | `payCash` (2,500¢ on F-001), owner hours via `addOwnerHours` | source-verified | Pass |
| Treatment inventory cost posts once at completion | spray completion | `applySprayWorkOrderCore` balanced `crop_protection`/`inventory`/`cash` posting | source-verified | Pass |
| Mechanical alternative cost posts once at Night | `start_work_order operation=weed` | `weedCompletionCharges`, `withWeedOrderTags` dedupe | source-verified | Pass |
| Pest pressure reduces daily stand quality | agronomy tick | `agronomy.ts#fieldPestQuality` → `dailyQualityProduct` | source-verified | Pass |
| Recent control suppresses quality loss for 21 days | agronomy tick | `sprayControlRecently`, `weededRecently`, `fieldPestQuality` floor/ceiling | source-verified | Pass |
| Beneficial suppression reaches the same quality path | agronomy tick | `fieldPestSuppression` → `fieldPestQuality` | source-verified | Pass |
| Harvest applies a settled pest value factor | `harvest_field` completion | `crop-completion-harvest.ts#pestValueFactor`, `pestSettledValueFactor`, `settledPestProfileId` | source-verified | Pass |
| Harvest lot value and grade persist on the lot | `harvest_field` | `harvestToInventory`, `settledLotPriceCents` inputs, `effectiveGradeForLot` | source-verified | Pass |
| Spot sale ignores caller prices and posts cash | `sell_spot` | `markets.ts#sellSpotLot`, `priceIsStateDerived` default false | source-verified | Pass |
| NAV includes inventory and growing crops | scoring | `scoring.ts#cropValues`, `NAV_BUCKET_BASES`, `scoreFarmRun` | source-verified | Pass |
| Above-threshold alert uses catalog crop value | `get_observation` | `pestObservationAlerts` called with `state` only from `observe-views.ts`; falls back to `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000` | source-verified | **Fail** (IPM-06) |
| Committed counterfactual isolates threshold discipline | — | no v6 IPM persona lane or calendar/no-treatment arm in committed artifacts | committed-artifact / source-verified | **Fail** (IPM-10) |

## Full trace

### 1. Exposed

Costs are realized through `scout_field_visit`, `spray_field`, `start_work_order operation=weed`, `release_beneficials` and their activation tools; revenue through `sell_spot` / elevator / specialty sale tools. NAV is exposed by `get_nav_breakdown` and `get_observation`. All are registered, provider-visible tools. **source-verified.**

### 2. Reachable

Reachable after planting and input delivery; opening cash (10,000,000¢) comfortably covers a 2,500¢ scout and profile-priced treatments. No hidden cash or certification gate prevents the persona from completing a scouting→treatment→harvest→sale cycle, provided the spray gate accepts the treatment decision (IPM-03). **source-verified.**

### 3. Executed / mutation

`postLedgerEntry` enforces balanced debits/credits and `accountBalanceCents` derives cash from the ledger, so handler-side subtraction cannot mint money; the paid-scouting helper `info-common.ts#payCash` also posts a balanced `professional_fees`/`cash` entry and re-derives cash from the ledger. Harvest completion consumes the settled profile id stored on `field.cropQuality` and calls `pestSettlementEconomics` with the catalog-derived crop value. **source-verified.**

### 4. Effective — where the persona's edge lives

`pestTreatmentDecision` defines the exact payback rule: treat only when `pressure >= economicThreshold` and preventable loss exceeds treatment cost; `pestLossBand` prices the preventable band at the profile's published efficacy; `pestSettlementEconomics` books the same cost/efficacy at harvest. The intent is coherent — restraint should pay when pressure is high and not when it is low. The implementation gap is IPM-03 (the *input pressure* to that decision is systematically too low) and IPM-06 (the *alert* that tells the agent to act uses the wrong crop value). **source-verified.**

### 5. Observable and recoverable

`get_nav_breakdown`, `get_observation`, `get_fields` and `get_scouting_history` disclose cash, NAV buckets, lots, active releases, resistance and scouting history. Rejections at sale are specific refusals with disposal handles rather than silent zeroing. **source-verified.**

### 6. Settled and durable

`scoreFarmRun` posts both holding and forced-liquidation NAV and reconciles profit from opening/terminal NAV; `assertStateInvariants` and persisted-json parsing reject negative/non-finite totals and unreconciled profit. Work-order and lot ids are deterministic per order; ledger postings use once keys. **source-verified.**

### 7. Repeatable and economical — separate result

**Technical repeatability:** source-level idempotency and invariants are present; no 365-day replay was run, so terminal-state durability is **not runtime-probed**.

**Economic viability:** **not demonstrated.** Source-only arithmetic proves the decision rule is coherent but cannot prove a profitable season. The committed `docs/reference/scripted-year-baseline.json` (dated 2025-11-30, ruleset `standard`) records three completed attempts with `profitable: false`, `harvestedCropLots: 0`, profit −23,045,970 / −27,508,202 / −16,597,981 cents (**committed-artifact**). It is dated, generic, and not a threshold-vs-calendar-vs-control comparison, so it cannot establish persona profitability or its absence today. No live model provider was invoked. **source-verified** for the absence of a persona lane.

### Worked alert example (source-derived, not runtime-probed)

`pestObservationAlerts` computes `cropValueCentsPerAcre = pestCropValueCentsPerAcre(crop) ?? 100,000`. `buildObservation` calls it with `state` only (no catalog), so the fallback always applies. For fusarium head blight on barley (catalog crop value 42,750¢/acre; cost 2,400¢; max loss 0.30; efficacy 0.60):

- true economic threshold = 2,400 / (42,750 × 0.30 × 0.60) = **0.312**
- alert threshold with flat 100,000¢ = 2,400 / (100,000 × 0.30 × 0.60) = **0.133**

So an observation can raise a `spray_field` alert at 15% pressure on barley while the advisory treatment and settlement economics say treatment does not pay until 31%. **source-verified arithmetic.**

## Issues

- IPM-06 (High): flat crop value in `pestObservationAlerts` misprices low-value crops.
- IPM-10 (Medium): no committed persona/counterfactual evidence for threshold-discipline profitability.
- IPM-03 (High): mispriced advisory pressure blocks justified treatment (see [03-thresholds.md](03-thresholds.md)).

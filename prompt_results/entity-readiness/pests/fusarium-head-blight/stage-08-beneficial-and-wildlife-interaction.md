# Stage 8 — Beneficial and wildlife interaction

**Verdict: fully functional.** Evidence: **source-verified**.
Finding: FH-08 (Low, documentation/route drift — not a code defect).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` registered | source-verified |
| R | `beneficialTargetsCrop` refuses incompatible crop before cash; wildlife control has payback gate | source-verified |
| X | `fieldPestSuppression` → `cropRelevantBeneficialSuppression` in agronomy tick; `wildlifeFieldFactor` trailing factor | source-verified |
| F | Both multiply the same `fieldPestQuality` that FHB pressure divides | source-verified |
| O | `activeBeneficialReleaseView`, `beneficialExpiryAlerts`, `get_wildlife_status` | source-verified |
| S | Beneficial records capped/dated; wildlife seam optional and state-derived | source-verified |

## Complete trace

- **Public tool/action and schema:** `release_beneficials` (`field-work.ts:1724`,
  args `beneficial_id`/`beneficialId`, `field_id`/`fieldId`, `lot_id`/`lotId`),
  `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`
  (`tools/registry/wildlife.ts#wildlifeToolEntries`).
- **Registration/availability:** each registered once; `release_beneficials`
  requires an active crop via the handler gate; wildlife tools have no hidden
  domain prerequisite.
- **Handler:** `releaseBeneficials` (`beneficials.ts:129-217`) gates by
  `beneficialTargetsCrop`, active-release cap (6), inventory lot and cash before
  posting `crop_protection`/`cash`; rejects `INCOMPATIBLE_BENEFICIAL`,
  `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`.
- **Engine mutation:** `agronomy.ts#fieldPestSuppression:844-862` calls
  `cropRelevantBeneficialSuppression` with `activePestIds` derived from the
  settled profile (`pestProfileIdsForPressure`), so only pressured guilds count;
  `wildlifeFieldFactor(field, clock, seed)` is passed as the trailing
  `wildlifeFactor` to `fieldPestQuality` (`:1742`). `fieldPestQuality`
  (`agronomy.ts:1050-1108`) requires `0 ≤ wildlifeFactor ≤ 1` and applies
  `withBeneficials(quality) = 1 − (1−quality)×factor`,
  `withWildlife(quality) = quality × factor`.
- **Scheduler/Night caller:** agronomy tick (same call site as FHB pressure).
- **Persisted state/invariants:** `field.beneficials` active records and
  `field.wildlife` seam; `MIN_SUPPRESSION = 0.4` (`beneficials.ts:63`) floors the
  multiplier; ids from `uniqueBeneficialReleaseId` across all fields.
- **Observation/alert:** `activeBeneficialReleaseView` exposes id, targets,
  days remaining and suppression; `beneficialExpiryAlerts` surfaces expiry;
  wildlife alerts carry `settlementInput:false` advisory basis.
- **Ledger/NAV settlement:** release purchase posts a balanced ledger pair;
  suppression changes realized quality/lot value, not cash directly.

## FHB interaction

`fieldPestQuality` divides by the FHB `diseaseFactor` and then applies the
beneficial and wildlife multipliers to the same quality number, so the two
biological interactions genuinely share the FHB pressure path. However:

- `BENEFICIAL_PROFILES` targets only `soybean_aphid`, `corn_rootworm`,
  `two_spotted_spider_mite` (`beneficials.ts:21-54`). No beneficial targets
  `fusarium_head_blight`, so `beneficialTargetsCrop('…','winter_wheat'|'barley')`
  returns false and `release_beneficials` is refused before cash moves. This is
  biologically correct (there is no marketed insect biocontrol for FHB) but
  means the stage-9 "next enabling tool: a beneficial release" is **not**
  available for this disease; the correct enabling tool is `spray_field`.
- `beneficialFieldFactor` without a `pestId` (the old scouting helper) takes the
  strongest release efficacy regardless of target and is used only by
  `activeBeneficialReleaseView` (an advisory read) — it is **not** the settlement
  path, which uses `cropRelevantBeneficialSuppression`. Correctly separated.
- `wildlifeFieldFactor` returns 1 when the optional seam is absent, so runs
  without wildlife records stay bit-identical.

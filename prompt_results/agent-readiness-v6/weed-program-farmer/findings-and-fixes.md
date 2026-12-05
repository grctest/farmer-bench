# Findings and fixes — 41 weed program

## H-41-1 (High) — Seedbank control term is per-tick, not per-day: one mechanical pass pins seedbank at 0 for 21 days
- **Evidence (source-verified):** soil.ts#advanceWeedSeedbank control = controlled?0.18:0 unscaled (:1263), while growth/cover scale by days (:1262,1264). Night caller passes days=1/4 and controlled=weededRecently (agronomy.ts:1371-1382); weededRecently window = 21 days × 4 ticks (agronomy.ts:434,453-467). Arithmetic: 84 ticks × 0.18 = 15.1 → clamped 0. Completion also already cut seedbank via mechanicalSeedbankAfter (crop-operations.ts:1666-1670) — double effect.
- **Exact fix:** `soil.ts#advanceWeedSeedbank`: `const control = input.controlled ? 0.18 * days : 0` — or better, make control a per-pass event handled only in completion and set Night controlled=false (keep escaped suppression only). Prefer completion-only: remove controlled debit from Night (pass controlled:false in agronomy.ts:1377) and keep the 21-day escape suppression. This matches "one pass, one cut" semantics of projectWeedSeedbank (soil.ts:1306-1316, one 0.18 per control event).
- **Positive:** one weeder pass (eff 1.0, seedbank 0.5) → completion cuts to ~0.5×(1−eff)… then Night ticks only add escaped growth when window lapses; after 21d seedbank >0 if escaped.
- **Negative:** no pass, stand present → seedbank grows 0.06/day; cover_mix → −0.05/day from cover term only.

## H-41-2 (High) — `tool=weeder|hoe` literal is silently ignored unless it matches owned fleet equipment id
- **Evidence:** registry-work-orders.ts:1001-1011 accepts rawTool only on owned machine/equipment match, else ignoredToolArg. weedToolForOrder defaults weeder unless equipmentId contains 'hoe' (application-constraints.ts:1018-1021). Activation gates (hoe non-rowcrop etc.) resolve from bound machine, not requested tool (activation:864-873). Charge follows resolved tool (agronomy.ts:750-767). Agent asking hoe gets weeder efficacy (medium stage 0.55 vs hoe 1.0) and 800 vs 1400 c/ac with only ignoredArgs to notice.
- **Exact fix:** In `createOperationWorkOrder` weed branch: map literals weeder→mechanical_weeder equipment, hoe→row_hoe (catalog ids) and require/bind that implement (reject UNKNOWN_TOOL if not owned, with enablingTool listing owned weed implements), instead of silent ignore. Echo resolvedTool in order data. Alternatively reject unowned literal with VALIDATION_ERROR + enablingTool `buy_machine`/`get_machinery_status`.
- **Positive:** owned row_hoe, tool=hoe, medium weeds row crop → activation hoe gates run, charge 1400/ac, efficacy 1.0.
- **Negative:** tool=hoe, no hoe owned → VALIDATION_ERROR naming owned implements, no order created, no charge.

## H-41-3 (High) — Effective herbicide does not reduce field weed seedbank; mechanical does — inverted ladder economics
- **Evidence:** applySprayWorkOrderCore seedbank writes only when underdosed/efficacy<0.85 (adds escapes) or large-stage herbicide (cut to max(0.35,×(1−0.3eff))) (crop-operations.ts:1104-1124). Full-rate small/medium herbicide: no seedbank write; Night then adds escaped growth (+0.06/day, controlled only counts operation=weed). Mechanical completion cuts seedbank by efficacy. Ladder prices herbicide 2800 vs weeder 800 c/ac (application-constraints.ts:1620-1630).
- **Exact fix:** In `applySprayWorkOrderCore`, when product is herbicide (productMode weed/herbicide class — use CROP_PROTECTION_LABELS herbicide product ids or label chemical flag, not substring 'herbicide' at :1028-1030), apply seedbank cut = seedbank × (1 − efficacyFactor×0.5) bounded below by large-stage floor logic; add spray to Night "controlled" definition OR rely on completion cut only (preferred, with H-41-1 fix).
- **Positive:** full-rate herbicide, small weeds, efficacy 0.9 → seedbank falls ~45% at completion, no escape add.
- **Negative:** underdosed herbicide → escapes added and no cut (existing subLabel path preserved).

## M-41-1 (Medium, transformed from prompt note) — Weed charge dedupe now structured, but exact-tick window + over-broad tagging remain
- **Evidence:** Prompt note claimed memo-contains suppression; current source: ledgerRecordsWeedOrder checks structured orderIds tag `weed-pass-order:<id>` (agronomy.ts:698-710) — the memo form is fixed. Remaining: (a) weedCompletionCharges only charges when lastProgressTick===completedClock.ticks (:741) — a completion settled in a tick where agronomy's completedClock differs is never charged (equality fails forever after); (b) withWeedOrderTags tags *all* postings from beforeCount (agronomy.ts:717-726), including a burst-repair posting in the same settleAgronomyCharges call; (c) dead helpers weedChargeMemo/ledgerRecordsWeedCharge (application-constraints.ts:1598-1610) have no caller in src/farmbench (grep source-verified) — duplicate authority confusion (Low).
- **Exact fix:** Charge condition: status complete && !ledgerRecordsWeedOrder (drop tick equality; keep tick only for pricing date). Tag only the weed posting: have settleAgronomyCharges return weedPostingIndex or tag inside it. Delete or wire ledgerRecordsWeedCharge into the charged path as the single helper (prefer structured tag; delete memo helpers).
- **Positive:** weed order completed tick T, agronomy runs T (normal) → charged once; re-run same tick → tag blocks second charge.
- **Negative:** agronomy tick T+1 first settlement → still charged once (new behaviour); burst+weed same tick → only weed posting tagged, burst posting untagged.

## M-41-2 (Medium) — Two resistance accrual authorities for weed passes
- **Evidence:** resistanceFactorAfterSpray (+0.15 underdose, trip increments) for sprays (agronomy.ts:678) vs resistanceStampAfterPass (+0.06/pass + trip) for weed stamps (application-constraints.ts:1842-1859) consumed by weedResistanceForOrder. Same field can carry two different resistance numbers (fieldMoaResistance vs field.weedResistance stamp).
- **Exact fix:** Make weedResistanceForOrder derive its stamp from fieldMoaResistance-consistent math, or document/publish both in get_field_status with distinct names. Prefer single perc-field map keyed by mode in fieldMoaResistance extended to weed passes.
- **Positive:** after identical same-mode passes spray vs weed, published resistance agrees.
- **Negative:** alternating modes → both authorities reset streak (assert).

## L-41-3 resolved (historical)
projectWeedSeedbank is wired to a status read (observe-alerts.ts:2121, lat crops.md Soil). Do not re-report as unwired. Verified source-present.

## Economic note (not a code finding)
No rotated/mechanical/treadmill counterfactual executed; profitability not established. README seeds 1–3 unprofitable (committed-artifact).

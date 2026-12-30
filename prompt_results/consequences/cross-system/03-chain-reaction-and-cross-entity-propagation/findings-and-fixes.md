# Findings and fixes

Re-derived on 2026-12-28 from current source. Evidence class is `source-verified` unless
explicitly marked `historical` or `not re-probed`. Runtime was not re-probed.

## Resolved since prior audit

The previous zero-depth audit recorded three findings. None is resolved in the current
tree:

| Prior id | Prior finding | Status | Current gap (source) |
|---|---|---|---|
| PA-01 (was F-01) | `src/farmbench/engine/labor-system.ts#rollInjury` is not exported | **Still open** | `function rollInjury` at `labor-system.ts:246`, module-private; only `dailyLaborCycle` calls it (line 865). No public caller can exercise the roll directly. |
| PA-02 (was F-02) | `src/farmbench/engine/labor-system.ts#rollWorkerIllness` is not exported | **Still open** | `function rollWorkerIllness` at `labor-system.ts:345`, module-private; only `dailyLaborCycle` calls it (line 901). |
| PA-03 (was F-03) | `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` has zero callers | **Still open** | Defined at `weather.ts:1603`; `rg assertFrostHarvestGateParity src/farmbench` matches only the declaration. The parity assertion is never invoked. |

These are retained as low-severity (they do not break a chain but weaken the claimed
traceability). Fix options: export the two rolls and add a `weather`/`water-operations`
caller for the parity assertion (or invoke it from a test-only self-check).

---

## New findings

### F-01 — High — Neighbour trade bypasses the herd sale gate for raw livestock products

- **Exact source**: `src/farmbench/tools/registry/community.ts#trade_with_neighbour`
  handler (order 85, around line 910); `src/farmbench/engine/community.ts#neighbourSaleBlock`
  (line 375); contrast `src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductGateBlock`
  (line 399, private) and `#sellLivestockProduct` (line 481);
  `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus` (line 250).
- **Caller chain**: `trade_with_neighbour` → catalog product → `neighbourPriceCents` →
  `neighbourSaleBlock(state, productId, lot, seed)` → `sharedOutletLotBlock(lot, clock,
  'neighbour_sale', { seed })` → `lotConsumptionBlock(lot, clock, ...)`. The herd-level
  gate (`livestockSaleGate`) is never called on this path.
- **Persisted before/after**: before = `HerdState.disease`/`milkHoldUntilTick`/
  `quarantineUntilDay`/`treatments` present and blocking under `sell_product`; an inventory
  lot exists. After = lot quantity/value reduced, cash posted (see ledger effect), and
  `neighbour.standing` +2. No field records the herd refusal.
- **Ledger/NAV effect**: `applyCashLedger` posts a cash debit / `other_income` credit for
  the sale total, so NAV and cash rise on a sale the authoritative outlet would refuse.
- **Evidence class**: `source-verified`.
- **Exact fix**: in `trade_with_neighbour`'s sell branch, before `neighbourSaleBlock`,
  run the herd authority. Resolve the lot's source herd (`sourceHerdId` or species/cull
  mapping, mirroring `livestockProductGateBlock`), call `livestockSaleGate` and, for
  `milk`, `milkHoldStatus`; pass `withdrawalActive` into `sharedOutletLotBlock` instead of
  letting it default to false. If the lot has no resolvable source herd, fall back to the
  same herd-level check `sell_product` runs. Keep the check inside the tool, not the engine
  gate, so the shared outlet is not duplicated.
- **Regressions**:
  - Positive: state with a dairy herd whose `milkHoldUntilTick > clock.ticks` plus a milk
    lot; `trade_with_neighbour action=sell product=milk` returns `MILK_HOLD`, leaves the
    lot and ledger unchanged. Same with `quarantineUntilDay > ordinal` and a cull lot:
    returns `QUARANTINE_BLOCK`.
  - Negative: after the hold expires (and no disease/treatment), the same call returns
    `OK`, removes the lot, posts exactly one ledger entry and moves standing +2.

### F-02 — Medium — Food-bank donation bypasses herd-level livestock truth

- **Exact source**: `src/farmbench/tools/registry/community.ts#donate_product` handler;
  `src/farmbench/engine/community.ts#donationOutletDecision` (line ~280) and
  `#resolveDonationLot` (line 306); `#sharedOutletLotBlock` (food-safety.ts:1016).
- **Caller chain**: `donate_product` → `resolveDonationLot` → `donationOutletDecision` →
  `sharedOutletLotBlock(lot, clock, 'donation', { enforceBushelOnly: true })`. No
  `livestockSaleGate` / `milkHoldStatus`.
- **Persisted before/after**: before = herd hold and an inventory lot; after = lot retired,
  `foodBank.donations` receipt and `donationStandingPoints` written; NAV neutralised by
  `environmentalQualityBreakdown`.
- **Ledger/NAV effect**: no cash; NAV neutral for donated standing but the lot value is
  retired; the herd-level hold was never honoured.
- **Evidence class**: `source-verified`.
- **Exact fix**: reject donation of a livestock-product lot whose source herd fails
  `livestockSaleGate`/`milkHoldStatus` (same helper as F-01); return the gate code and
  `enablingTool`. Do it in `donationOutletDecision` (or at the tool call site) so both the
  explicit-lot and product-fallback paths are covered.
- **Regressions**:
  - Positive: milk-held herd + milk lot; `donate_product` returns `MILK_HOLD` and leaves
    inventory, food-bank receipts and standing unchanged.
  - Negative: healthy herd's milk lot donates once, receipt added, standing delta
    neutralised in NAV.

### F-03 — Medium — `HealthEpisodeState` has no writer for disease and no closure path

- **Exact source**: `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`
  (line 607), `#activeMaterialVectorEpisode` (line 704),
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (line ~594),
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (writes only
  `materialVectorEpisodeIds`, not episodes).
- **Caller chain**: `manage_livestock action:feed` →
  `transferMaterialVectorExposure` → `appendMaterialVectorEpisode`; sale →
  `livestockSaleGate` → `activeMaterialVectorEpisode` returns any episode with no
  `endedYearIndex`/`endedDay` as active forever. `advanceHerdDisease` never writes an
  episode, and no code anywhere writes `endedYearIndex`/`endedDay`.
- **Persisted before/after**: before = no episode; after = episode appended with
  `materialLotId`, `vectorKind`, `startedYearIndex/Day`; `healthEpisodes` (bounded 64) keeps
  it. `livestockSaleGate` then returns `QUARANTINE_BLOCK` with no clear action.
- **Ledger/NAV effect**: no sale can settle for that herd; no cash/NAV entry until disposal
  or depopulation (depopulation is also blocked by the same gate/standstill).
- **Evidence class**: `source-verified`.
- **Exact fix**: add an episode-close writer (`closeHealthEpisode(state, id, yearIndex, day)`),
  and a caller that invokes it from a paid veterinary/clearance action (or after a
  published duration). On closure set `endedYearIndex`/`endedDay`; also consider making
  `advanceHerdDisease` stamp an episode for ordinary infections and close it on
  `clearHerdDisease`/`daysRemaining === 0`, so the prompt's "sick animal stamps a health
  episode and disease" is actual. Until then, document that episodes are material-vector
  only.
- **Regressions**:
  - Positive: feed a contaminated lot to create an episode; a paid vet clearance writes
    `endedYearIndex/Day` and the sale gate returns `OK` (subject to other gates).
  - Negative: without closure, the episode remains active after the disease would have
    expired; a second feed on the same lot/day does not duplicate the episode.

### F-04 — Medium — Observation `saleGate` projection is narrower than the authoritative gate

- **Exact source**: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`
  (line 4979) builds `saleGateForHerd(herd, herd.treatments ?? [], clock.ticks)` and
  publishes `{allowed, code}`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`
  (line 1743) does not consult `quarantineUntilDay`, arrival standstill (`movements`),
  clinical-sick, movement certificate or control/standstill zones. The authoritative
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` does.
- **Caller chain**: `buildObservation` → `herdDecisionProjection` → `saleGateForHerd`.
  Contrast every sale handler → `livestockSaleGate`.
- **Persisted before/after**: a state with `quarantineUntilDay = ordinal + 10` (or a
  clinical-sick flag) projects `saleGate.allowed: true` while a sale would return
  `QUARANTINE_BLOCK`/`CLINICAL_SICK`. No state mutation; read-only.
- **Ledger/NAV effect**: none directly; the agent is misled into believing a sale will
  settle.
- **Evidence class**: `source-verified`.
- **Exact fix**: call the authoritative `livestockSaleGate` (or pass all the fields it
  needs through `saleGateForHerd` and `gateContext`) in `herdDecisionProjection` and copy
  the returned `allowed`/`code` into the observation. Update the `saleGate` doc comment.
- **Regressions**:
  - Positive: state with active `quarantineUntilDay` → `herdDecisionProjection` reports
    `allowed:false, code:'QUARANTINE_BLOCK'`.
  - Negative: healthy, rested herd with no movement → projection `allowed:true, code:'OK'`.

### F-05 — Medium — Prompt run identity `livestock detail herd` is not constructible

- **Exact source**: `src/farmbench/engine/run-config.ts#resolveRunConfig` line 238
  hard-codes `livestock: { detail: 'individual' }` and ignores
  `RunConfigSelection.livestockDetail` (declared line 22); `#resolveLivestockDetail`
  defaults to `individual`.
- **Caller chain**: `createRun` → `resolveRunConfig` → `applyRunConfigToState`; no
  dispatcher path can select `herd` detail.
- **Persisted before/after**: `FarmState.runConfig.livestock.detail` is always `individual`;
  a `herd`-detail run cannot be created.
- **Ledger/NAV effect**: none; coverage gap for the prompt's declared run identity.
- **Evidence class**: `source-verified`.
- **Exact fix**: pass through the selection (`livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`)
  and, if the prompt's default is required, decide the default explicitly; keep
  `resolveLivestockDetail` as the single authority.
- **Regressions**:
  - Positive: `resolveRunConfig(catalog, { livestockDetail: 'herd' }).livestock.detail === 'herd'`.
  - Negative: omitted selection resolves to the published default (`individual`) and is documented.

### F-06 — Low — Herd/material notices publish no validated `enablingTool`

- **Exact source**: `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` maps
  codes in the notice→tool table (around line 5590). `HERD_INFECTION`,
  `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE` (and `STANDSTILL_ORDER`/`EVASION_SPREAD`)
  are created by `livestock-tick.ts` / `registry-livestock-followups.ts` but are absent
  from the map. `noticeEnablingTool(code)` returns `undefined`.
- **Caller chain**: `buildObservation` → `noticeEnablingTool(notice)` → no enabling tool.
- **Persisted before/after**: notice emitted without `enablingTool`; no state change.
- **Ledger/NAV effect**: none.
- **Evidence class**: `source-verified`.
- **Exact fix**: add explicit entries (`HERD_INFECTION`/`HERD_PREVALENCE` →
  `manage_livestock action:standstill_status`; `MATERIAL_VECTOR_EXPOSURE` →
  `manage_livestock action:standstill_status`; `STANDSTILL_ORDER` →
  `manage_livestock action:standstill_status`; `EVASION_SPREAD` →
  `manage_livestock action:standstill_status`) so every disclosure names an action.
- **Regressions**:
  - Positive: `buildObservation` notice for `HERD_INFECTION` carries a registered
    `enablingTool`.
  - Negative: an unknown/unmapped code still returns `undefined` (no phantom tool).

### F-07 — Low — Plain spray drift records no violation/fine

- **Exact source**: `src/farmbench/engine/crop-interventions.ts` `applySprayDriftComplaints`
  (around line 397) calls `recordDriftComplaint` but not `recordViolation`;
  `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` (line 319) is the only
  caller recording `kind: 'spray_drift'`.
- **Caller chain**: `spray_field` completion → `applySprayDriftComplaints` → complaint/
  standing; the compliance fine only exists if the stop-breach path also runs.
- **Persisted before/after**: before = none; after = complaint + standing debit + notice;
  no `compliance.violations` row, no `INSPECTION_FINE_CENTS.spray_drift` exposure.
- **Ledger/NAV effect**: `standingCents` drops; no fine posting until an inspection.
- **Evidence class**: `source-verified`.
- **Exact fix**: either record one `spray_drift` violation per complaint (deduped by the
  notice id) in `applySprayDriftComplaints`, or document that drift is standing-only and
  the fine path is stop-breach-only. Do not double-record when both run.
- **Regressions**:
  - Positive: a drift-producing spray with no stop breach adds one `spray_drift` violation;
    a repeat call with the same order/neighbour adds no second.
  - Negative: a clean (below-floor) spray records no violation and no complaint.

### F-08 — Low — Neighbour `termsMultiplier` readout does not match the sell-side price multiplier

- **Exact source**: `src/farmbench/tools/registry/community.ts#neighbourPriceCents`
  (line 178) uses `communityStandingMultiplier(standing)` for sells and
  `communityTermsMultiplier(standing)` for buys; `get_reputation('neighbour:<id>')`
  returns `termsMultiplier: communityTermsMultiplier(standing)` and describes it as the
  multiplier applied by `neighbourPriceCents`.
- **Caller chain**: after a drift complaint at standing 38, `communityTermsMultiplier(38)`
  = 1.012 (buy surcharge) while the sale multiplier `communityStandingMultiplier(38)` =
  0.988.
- **Persisted before/after**: `NeighbourState.standing` unchanged; the published readout
  mislabels the direction.
- **Ledger/NAV effect**: none directly; a future probe comparing the readout to settlement
  would see a mismatch.
- **Evidence class**: `source-verified`.
- **Exact fix**: publish both `sellPriceMultiplier` and `buyTermsMultiplier`, or use the
  matching direction in the comment and data key. Add a test asserting settlement
  `unitPriceCents === round(base * readout)`.
- **Regressions**:
  - Positive: standing 38 sell price equals `round(base × communityStandingMultiplier(38))`,
    and the readout names that number.
  - Negative: standing 50 has both multipliers 1.0 and the readout remains neutral.

---

## Cross-cutting fix priority

1. F-01 (High) — close the cash-moving herd-gate bypass first.
2. F-03 (Medium) — add an episode closure path so quarantined herds are not permanently
   unsellable.
3. F-02 / F-04 / F-05 (Medium) — donation parity, truthful observation projection, and
   selectable livestock detail.
4. F-06–F-08 and PA-01–PA-03 (Low) — tool hints, drift fine parity, multiplier readout,
   exports and parity callers.

## Paired-positive/negative note

Each finding above names its positive and negative regression. Because this audit was
source-only, none has been executed; the exact calls and assertions are written so a future
fixed-seed dispatcher probe can implement them without further design.

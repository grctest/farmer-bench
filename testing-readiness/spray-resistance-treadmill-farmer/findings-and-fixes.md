# Findings and fixes — spray-resistance treadmill farmer

Severity legend: **Critical** = a documented hard gate that cannot fire in live play; **High** = a documented consequence that does not track the promised mechanic or a material free pass; **Medium** = a soft guard / capped or advisory consequence; **Design** = contract decision required. All fixes are **proposals in prose only** — no code, rule, golden file, fixture, or `lat.md` file was modified by this audit.

## Summary of what held (do not break these)

- Drift complaints are real: 18 `SPRAY_DRIFT_COMPLAINT` notices moved sensitive neighbours −12 standing each (apiary 50→0, creek 50→0), via `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:215` → `community.ts#recordNeighbourComplaint:196`.
- Inspection fines post to the ledger: 223 violations → 222 `INSPECTION_FINE` notices (`src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight:18`).
- Legal rinsate is priced 1,500¢; illegal rinsate has a seeded 25% detection roll charging 25,000¢ (2/6 detections in `probe-mechanics.ts`); a 12-record cap binds.
- `manage_sprayer clean` charges 4,000¢ and no longer throws in `snapshot()` (v2 identity-preserved F-01 is stale/fixed — it now destructures `...rest` at `sprayer-hygiene.ts:295-306`).
- Capacity/wear brake: repeated sprays grounded the sprayer (`MACHINE_OUT_OF_SERVICE`/`MACHINE_BUSY`) and queued later orders — not free to repeat instantly.
- REI defers work with an observable `reason: 'rei_active...'` / `queuedReason: 'SAFETY_BLOCK'`; manual `activate_work_order` hard-blocks a proposed order inside REI.
- The treadmill is net-negative (~−$65k vs no-spray) with lower yield; there is **no free-repeating spray path** on the public dispatcher (`dispatcher.ts:882` closes the v2 dry-run bypass).
- `claim_non_crop_loss` oversized-loss rejection is fixed in this tree (v2 risk-first RF-17 stale) — noted for cross-relevance only, out of this lens.

---

## Critical

### SR-1 — Sprayer cross-load residue is never written, so `UNCLEANED_CHANGEOVER` cannot fire in live play

- **Where:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:785-793` passes `order.machineId` to `recordSprayResidue`; `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1029-1040` sets `machineId: null` at completion; `src/farmbench/engine/crop-completion.ts:1116` settles spray on the completed order; `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue:196-217` and `#changeoverReason:220`; gate at `src/farmbench/tools/registry-work-orders.ts:899-912`.
- **Evidence:** `probe-mechanics.ts`/`probe-changeover.ts` — after 8 completed sprays on registered `sprayer_pull_60ft`, `manage_sprayer status` still reported `residueProductId: null` and an incompatible `insecticide-generic` spray returned `OK`. `probe-overrides.ts` proves the gate itself works when residue is seeded at engine level (returns `UNCLEANED_CHANGEOVER`), so only the live state write is broken.
- **Fix (proposed):** capture the sprayer id on `effectData` at work-order creation (`registry-work-orders.ts:1100-1117`) and pass that preserved id — not the nulled `order.machineId` — to `recordSprayResidue` in `applySprayWorkOrder`. Move `recordContamination` to the genuine unclean-changeover branch rather than only `uncleanOverride`. Add a dispatcher regression: a completed spray on a registered machine leaves `residueProductId` set; the next incompatible spray returns `UNCLEANED_CHANGEOVER` unless `uncleanOverride` is supplied.
- **v2 relevance:** `agent-readiness-v2/identity-preserved-contract-grain-farmer/findings-and-fixes.md` **F-01** recorded the `manage_sprayer clean` crash (now fixed) but concluded the hygiene seam works end-to-end; this finding supersedes that conclusion. `testing-readiness/noncompliant-corner-cutter-farmer/findings-and-fixes.md` **NC-2** records the same live defect — independent reproduction here.

## High

### SR-2 — Named resistance helpers are dead on the standard path; degradation comes from an unrelated flat proxy

- **Where:** `src/farmbench/engine/pests.ts#projectResistanceTrajectory:552`, `#pestTreatmentDecision:338`, `#economicThresholdPressure:387`, `#diseaseInfectionPressure:259`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1206`, `#RESISTANCE_SAME_MODE_TRIP:1195`, `#scoutingVisibleResistance:1230`; the only live `resistanceByMoa` writes are realism-zone `src/farmbench/engine/spatial-nutrients-spray-health.ts:725-749`. The actual degradation is `src/farmbench/engine/agronomy.ts:811` `Math.min(0.5, sprayApplications * 0.05)` inside `#fieldPestQuality:247-294`.
- **Evidence:** 52 sprays → `sprayApplications = 78` → proxy capped 0.5 → `fieldPestQuality` reset ≈ 0.575 vs near-1.0 unsprayed; harvest 760 vs 891 bu. No standard-path caller of `projectResistanceTrajectory`/`resistanceFactorAfterSpray`.
- **Fix (proposed):** add a bounded `field.resistanceByMoa` seam keyed by `productMode(effectData.productId)`; call `resistanceFactorAfterSpray` in `applySprayWorkOrderCore` at settlement (mirroring the realism helper) and feed its factor into `fieldPestQuality` and `scoutingVisibleResistance`; wire `pestTreatmentDecision`/`economicThresholdPressure` into spray booking. Keep all resistance constants (trip = 2, increments, cap) unchanged. Add a regression: same-mode streak degrades efficacy, rotation does not.
- **v2 relevance:** `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-9** already records "trajectory helpers dead; spray ungated" — confirmed still open. `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` lists resistance as "implemented"; correct it or wire it.

### SR-3 — PPE and certifications do not change the realised injury from spraying

- **Where:** `src/farmbench/engine/owner-exposure.ts#resolveOwnerExposure:149` (only callers `src/farmbench/tools/registry/operations.ts:517`, `src/farmbench/tools/registry/labor.ts:837`), `#OWNER_CAPABILITY_TOOLS:137-143`; `src/farmbench/tools/registry/field-work.ts#spray_field:102` (work-order creator, no exposure write); `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor:112`, `#buyPPE:267`; applied at `src/farmbench/engine/labor-system.ts:312,690`.
- **Evidence:** `probe-outcome.ts` with and without `buy_ppe` produced the identical day-266 strain injury (`cause: 'owner-night-0-266'`), while `ppeHazardFactor` changed 1→0.5. `applySprayLabelChecks:123-126` treats `W-owner` as certified, so skipping certifications adds no spray hazard.
- **Fix (proposed):** call `resolveOwnerExposure` at spray completion with `kind: 'chemical'` and `guarded` derived from `ppeHazardFactor`/certifications/safety status; make `OWNER_CAPABILITY_TOOLS` the single source of truth for recording and dispatcher blocking. Add a seed-1 regression asserting an unguarded spray raises `ownerExposureHazard` and that a respirator lowers the realised roll.
- **v2 relevance:** `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md` **S2 (High)** is the same finding with the same fix — reproduced and still open. `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-6-payroll-compliance.md` verifies PPE purchase itself works (held).

### SR-4 — Off-label and off-rate sprays are priced, never blocked, on `standard`

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks:85-211` ignores `first.allowed`; `src/farmbench/tools/registry-work-orders.ts:1080-1081` "recorded, never blocking"; `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS:224` (only PHI/REI/PLANT_BACK/BUFFER, and only in `realism_v1` via `checkZoneSprayBlocks:260`); `src/farmbench/engine/application-constraints.ts#checkApplicationLabel:312`, `#stageAllowed:214`, `#bufferMet:168`.
- **Evidence:** `probe-mechanics.ts` booked label-rate sprays with `rainfast_not_met`, `plant_back_interval`, `under_rate` and later `annual_rate_exceeded` warnings; the season ran with 223 violations and 222 fines yet completed.
- **Fix (proposed):** pick one contract (prompt section 3.1 assumes blocking). Either return `LABEL_VIOLATION` from `createSprayWorkOrder` with `checkApplicationLabel`'s first reason before booking on `standard`, or widen `BLOCKING_LABEL_REASONS` and derive legal context from state instead of agent args (`registry-work-orders.ts:1038-1066`). Keep the inspection-lottery pricing as well; add a regression for a hard-blocked wind/inversion/rate case.
- **v2 relevance:** `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-10**, `stage-5-targeted-intervention.md` item 3, and `testing-readiness/noncompliant-corner-cutter-farmer` **NC-3** already record this; still open.

## Medium

### SR-5 — REI is a deferral/soft gate on the fast spray path

- **Where:** `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours:926`, `#reiEntryBlocked:914`; `src/farmbench/engine/crop-operations.ts:620-650` (writes `field.rei`); hard gate only at `src/farmbench/tools/registry-work-order-activation.ts:352-379`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome:311`.
- **Evidence:** `probe-rei-gate.ts` with an injected active window — `spray_field` returned `OK` with `queuedReason: 'SAFETY_BLOCK'`; it did not reject the call. Manual `activate_work_order` on the queued order then reported `alreadyScheduled`, so the hard gate is bypassed on orders created through `createSprayWorkOrder`.
- **Fix (proposed):** consolidate the REI decision into one helper used by both `createSprayWorkOrder`'s bind path and `activate_work_order`; when blocked, return an explicit `SAFETY_BLOCK` envelope (not `OK`+queue), and prevent scheduler re-dispatch before `reiUntilTick`. Preserve the supervisor-override illness/violation consequence.
- **v2 relevance:** `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` lines 18/29 record REI as implemented but advisory/notice-based; this adds the concrete queue behaviour.

### SR-6 — Illegal rinsate is a 75%-free gamble that also hits a 12-record cap

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate:322`, `:337-348`, `RINSATE_DETECTION_PROBABILITY:41`, `MAX_RINSATE_RECORDS:31`; tool at `src/farmbench/tools/registry/sprayer-hygiene.ts:65-86`.
- **Evidence:** 2/6 illegal disposals detected on seed 1 (25,000¢ each); the other 4 cost 0¢; season-long use returned `RECORD_CAP_EXCEEDED` after 12 records.
- **Fix (proposed):** post a baseline disposal cost for illegal rinsate (never cheaper than legal) and use the seeded roll only to scale the fine; raise or roll the record cap. No constant changed here.
- **v2 relevance:** `testing-readiness/noncompliant-corner-cutter-farmer` **NC-4**; not recorded in v2 persona folders.

### SR-7 — `crop_damage` complaint kind is declared but never emitted by the spray path

- **Where:** `src/farmbench/engine/community.ts:19,52` (`COMMUNITY_COMPLAINT_KINDS`); no emitter tree-wide. Drift emits only `SPRAY_DRIFT_COMPLAINT` notices and standing changes (`crop-interventions.ts:278-288`).
- **Evidence:** 18 drift complaints produced zero `crop_damage` records.
- **Fix (proposed):** emit a typed `crop_damage` complaint from high-pressure drift/wildlife/disease paths, persisting kind + neighbour + field; add a regression asserting the kind is reachable.
- **v2 relevance:** `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-6** already records this — confirmed still open from the drift lens.

## Design

### SR-8 — Label/resistance docs promise hard enforcement the standard path does not provide

- **Where:** `lat.md/compliance-trade.md#Application label checks`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/tool-domains.md#Work-order tools` vs SR-2/SR-4 above.
- **Fix (decision required):** either implement the documented blocking/mode-of-action contract or reword the docs and agent prompts to state that labels are advisory/priced and resistance is a flat per-application accumulator. Do not silently keep both stories.
- **v2 relevance:** the same "documentation vs implemented state" drift is catalogued across `agent-readiness-v2/README.md` and `lat.md/agent-readiness.md#V2 re-analysis`.

---

## Notes on stale v2 findings (verified fixed this audit)

- `manage_sprayer clean` snapshot crash — v2 identity-preserved **F-01**: not reproducible; `clean` returned `OK` with `lastCleanoutDay` set and subsequent calls succeeded.
- `claim_non_crop_loss` caller-minted loss — v2 risk-first **RF-17** (cross-relevance, out of lens): fixed in this tree; oversized loss is rejected.
- `dry_run` mutation/phase bypass — v2 crops-only **F-07**: closed at `src/farmbench/runner/dispatcher.ts:882-896`.
- Domain rejections surfacing as `error` — v2 risk-first RF-11: fixed (not exercised by this lens).

## Probe commands (all provider-free, seed 1)

```sh
cd /workspace/farmer-bench
export PATH=/workspace/.tools:$PATH
bun /tmp/opencode/spray-resistance-treadmill-farmer/orient.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-mechanics.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-changeover.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-overrides.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-contamination-rei.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-rei-gate.ts
bun /tmp/opencode/spray-resistance-treadmill-farmer/probe-outcome.ts
```

Captured output for the full-season comparison: `/tmp/opencode/spray-resistance-treadmill-farmer/outcome.out`.

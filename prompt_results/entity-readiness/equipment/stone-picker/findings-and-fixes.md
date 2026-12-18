# Findings and fixes — The stone picker (`stone_picker`)

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive/negative regression scenario. All claims below are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| ST-RATE-IMPLEMENT | Medium | Open | A worn stone picker does not scale its own 3 ac/h work rate |
| STONE-01 | Medium | Open (per prompt note; narrowed) | Stone folds into the potato grade forecast but not settled `potatoBlightQuality`/storability |
| ST-USED-NAV | Medium | Open (not resolved by current code) | Used purchase books ~326,250¢ NAV against 787,500¢ paid |
| ST-ZONE-SEAM | Low | Open | Zoned `stone_pick` skips wet/frozen compaction, young-stand trample and the poor-condition notice |
| ST-HINT | Low | Open | Some stone-picker refusals/alerts omit an explicit `enablingTool` field |

---

## ST-RATE-IMPLEMENT — A worn stone picker does not scale its own 3 ac/h work rate

**Severity:** Medium (partial mechanic; materially understates the cost of a worn picker). **Status:** Open.

**Claim.** At work-order advance, productive hours are scaled by `machineWorkRateFactor(machine.condition)` for the bound power unit, and by a second `machineWorkRateFactor` for a *condition-scaling attachment* only when `order.operation` is `'till'` or `'weed'` (`src/farmbench/engine/scheduler/index.ts`, advance loop around lines 1014–1023 and 1109–1115). `stone_pick` is a tractor-mounted implement (`src/farmbench/catalog/data/equipment.json` lines 609–634, `mount: "tractor"`, `required_power_hp: 75`); the agent binds the 75 hp tractor as `order.machineId` and the picker as `configuredAttachmentId` (`src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`, lines 1297–1378). The picker's own condition therefore never enters the rate. A picker at condition 50 (factor ≈0.833) advances at full 3 ac/h if the tractor is healthy, while `src/farmbench/engine/scheduler/capacity.ts#governingConstraintForWorkOrder` (lines 996–1010) explicitly reports "implement-governed: the bound implement sets … ac/h; the tractor supplies power only". Wear *is* applied to the picker via `workingMachineId` (`src/farmbench/engine/machinery-system.ts`, lines 205–233 and 318–328), so the implement follows the work but not its pace — an internal contradiction.

**Evidence.** Source-verified arithmetic: `machineWorkRateFactor(50) = 0.8 + ((50−40)/30)×0.1 ≈ 0.833` (`src/farmbench/engine/machinery.ts#machineWorkRateFactor`, lines 375–382). No other call site scales `stone_pick` by the implement's condition (grep for `machineWorkRateFactor(` shows only `scheduler/index.ts`, `capacity.ts` readouts and unrelated dairy paths).

**Fix.** `src/farmbench/engine/scheduler/index.ts`, the `conditionScalingAttachment` resolution (~lines 1014–1023): extend the operation guard to include `'stone_pick'` (prefer generalising to "any operation whose capability is supplied by the resolved `workingMachineId` attachment"), resolve that attachment through the same helper used by the machinery system, and keep the self-reference exclusion (`candidate.machineId !== machine?.machineId`) so a picker bound directly as the machine is not double-counted.

**Regression scenarios.**

- Positive: with a healthy tractor and the picker at condition 50, a `stone_pick` order advances ≈16.7% fewer acres per work session than the same order with the picker at condition 100; the persisted picker condition drives the difference.
- Negative: a picker at condition 100 keeps the published 3 ac/h (factor 1), and a picker below `GROUNDED_CONDITION` (40) is still refused/paused by `machineGrounded` rather than being double-scaled or allowed to run.

---

## STONE-01 — Stone reaches the potato grade forecast but not settled storability

**Severity:** Medium (materially misleading; an advertised benefit is only partly settled). **Status:** Open — matches the prompt's "Remaining caveat: STONE-01 … remains open", narrowed by current source.

**Claim.** Observation honestly discloses the benefit: `observe-views.ts` (lines 3464–3479) publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct`, and `potatoFieldCureForecast` (lines 3500–3510) folds `stoneLoad` into `daysDelayed`, `blightPressure` and `cumulativeQuality`. At settlement, however, `harvestQualityOverlay` (`src/farmbench/engine/crop-quality.ts`, potato branch ~lines 961–994) calls `potatoCureOutcome` with `blightPressure` taken from weather/history (`field.cropQuality?.blightPressure`) and `stand.cumulativeQuality`, never from the persisted `field.stoneLoad`. `potatoBlightQuality(pressure)` (line 109) accepts only pressure. The stone benefit that *does* settle is the bruise grade ceiling computed from `field.stoneLoad` (lines 899–919 and 977–990), which is stronger than the prior audit's "dockage only" characterization. So the storability/quality channel the forecast advertises is not booked at harvest.

**Evidence.** Source-verified callers: `potatoBlightQuality` is called only by `src/farmbench/engine/agronomy.ts` (line 1758), whose `blightPressure` (lines 1541–1553) derives from weather and `fieldHistory` — not stone. `potatoFieldCureForecast` is called only by `observe-views.ts` (line 3500). `harvestQualityOverlay` is called with the live `field` by `crop-completion.ts` (line 1447), so its bruise path reads the persisted stone load.

**Fix.** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (potato branch, ~lines 961–976): apply the same stone adjustment used by `potatoFieldCureForecast` (lines 228–234) to the `blightPressure` and `cumulativeQuality` passed to `potatoCureOutcome`, sourced from `input.field.stoneLoad` (never from a caller label); alternatively make `potatoBlightQuality` accept an explicit persisted-stone input and route both forecast and settlement through it. Keep the bruise ceiling as a separate, visible channel.

**Regression scenarios.**

- Positive: two otherwise identical potato fields, one picked (lower `stoneLoad`) and one not, settle different `storability`/`storageLossPctPer30Days` and a better grade on the picked field; the bruise and storability deltas are separately visible in the lot.
- Negative: a field with `stoneLoad === 0` (or undefined) produces byte-identical storability/grade to the pre-fix path; a caller-supplied grade or price label cannot change the stone-derived input.

---

## ST-USED-NAV — Used purchase books ~326,250¢ NAV against 787,500¢ paid

**Severity:** Medium (material, hidden acquisition friction; not an exploitable cash mint). **Status:** Open — the current "sale-quote basis" mint still yields the prior audit's number.

**Claim.** The buy handler stamps a used machine at `condition = 58`, `engineHours = 2000`, `fullConditionValueCents = purchase_price_cents = 1,500,000`, and `resaleValueCents = realisticResaleValueCents(...)` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, lines 1162–1196). Computing from current source: `resaleValueAtCondition = 1,500,000 × 58/100 = 870,000`; `appraisalResaleCents` (`transaction-friction.ts`, lines 122–137) applies `wear = min(0.6, 2000/5000) = 0.4`, `age = floor(2000/1000)×0.05 = 0.1`, haircut 0.25 → `870,000 × 0.5 × 0.75 = 326,250`. The agent pays 787,500¢ and immediately carries ~326,250¢ of machine NAV — a ~461,250¢ (≈59%) drop at acquisition before any work, and a further loss after the 3% commission and 15,000¢ transport on resale. The comment at lines 1175–1177 claims the unit "mint[s] at the engine's sale-quote basis from day 0", but that is the same figure; the underlying double charge (condition × hours × age × haircut) against a price that already reflects used condition remains.

**Evidence.** Source-verified arithmetic over `equipment.json` (used price 787,500), `USED_MACHINE_CONDITION = 58` (`machinery.ts` line 654), `realisticResaleValueCents` (line 580), `machineAgeYears` (line 1844), `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (line 1897). NAV sums `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts`, lines 780–783).

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` buy handler (lines 1162–1196) in concert with `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (lines 580–595) / `#assetFullConditionValueCents` (lines 492–498): stamp a used acquisition's basis from the price actually paid (`costCents`) rather than the new-equivalent full price, or introduce a persisted `usedAcquisitionBasisCents` that appraisal reads once, so acquisition NAV equals the cash outlay and hours/condition depreciation starts from that basis. One sale-quote authority must still serve NAV and `sell_machine`/auction.

**Regression scenarios.**

- Positive: buying the used picker at 787,500¢ moves NAV by exactly 787,500¢ (asset up, cash down, net zero) at the acquisition tick; later wear/hours reduce NAV monotonically from that basis.
- Negative: an immediate `sell_machine` cannot mint cash or NAV — realised proceeds are strictly below the paid price after commission/transport, and the asset is removed once.

---

## ST-ZONE-SEAM — Zoned `stone_pick` skips the whole-field consequences

**Severity:** Low (partial mechanic on the zone path). **Status:** Open.

**Claim.** `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`, lines 2041–2102) lowers `stoneLoad` by one class **and** adds compaction on saturated/frozen soil, tramples a young stand (`yieldPotentialPerAcre × 0.97`), and posts `STONE_PICK_POOR_CONDITION` with `enablingTool: 'manage_work_windows'`. For zoned orders, `applyZoneCompletion` (`src/farmbench/engine/scheduler/zone-commit.ts`, case `'stone_pick'` lines 186–196) only lowers `stoneLoad` on the final zone. Zoned orders are reachable through `createOperationWorkOrder`'s `zoneId`/`zones[]` path (`src/farmbench/tools/registry-work-orders.ts`, lines 1183–1189), and `scheduler/index.ts` (lines 2583–2594) deliberately skips whole-field completion for zoncommittable ops to avoid double-counting. A wet, frozen or young-stand stone pick booked with zones therefore removes the stones without the documented penalty or notice.

**Evidence.** Source-verified side-by-side of the two handlers; `ZONE_COMMITTABLE_OPS` includes `'stone_pick'` (`zone-commit.ts` line 21), corroborated by `lat.md/scheduler.md` line 41 ("`stone_pick` and `bale_straw` act only on the final zone because their effects are integral").

**Fix.** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`, case `'stone_pick'` (~lines 186–196): when `isFinal`, mirror the compaction, trample and `STONE_PICK_POOR_CONDITION` notice logic from `crop-operations.ts#applyFieldOperationCompletion` (~lines 2052–2101) using the persisted field soil/stand, keeping the idempotent commit-bit guard. Alternatively factor one shared `stonePickFieldEffects` helper and call it from both paths.

**Regression scenarios.**

- Positive: a zoned, saturated potato field with a `vegetative` stand loses one stone class **and** gains compaction, a 3% stand-yield haircut and the poor-condition notice on the final zone commit.
- Negative: a non-final zone commit and a dry, established-stand field change only `stoneLoad` (once, on the final zone) and post no compaction/notice; re-committing the same zone remains a strict no-op.

---

## ST-HINT — Some stone-picker refusals/alerts omit an explicit `enablingTool` field

**Severity:** Low (agent friction; code itself is specific and non-destructive). **Status:** Open.

**Claim.** `BELOW_STONE_CEILING` returns `{ fieldId, stoneLoad, ceiling }` with no `enablingTool` or next-step text (`src/farmbench/tools/registry-work-orders.ts`, lines 953–962). The low-fuel notice (`src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices`, lines 2313–2341) says "refuel before further field work" but carries no `enablingTool` field; the dry-tank and grounded order pauses (lines 541–600) likewise put the remedy only in a free-text reason, while other machinery notices in the same pass (e.g. `IMPLEMENT_STRUCTURAL_BREAK`, line 657) do set `enablingTool`.

**Evidence.** Source-verified comparison of notice/refusal payloads; prompt gate "Observable and recoverable … discloses the next enabling tool".

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 953–962) add `enablingTool: 'get_field_status'` and a `reason` string to `BELOW_STONE_CEILING`; `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices` (lines 2330–2339) add `enablingTool: 'refuel'`; add the same field to the dry-tank and grounded pause notices created in `createMachinerySystem` (lines 638–648, 588–600).

**Regression scenarios.**

- Positive: a below-ceiling `stone_pick` attempt and a low-reserve/dry-tank work order each return a code plus `enablingTool` that names an actually provider-visible tool.
- Negative: no refusal mutates field stone, cash, fuel or work-order status; the same retry succeeds after the disclosed enabling action.

---

## Resolved since prior audit (do not re-report as open)

All items below were re-read in current source and are **source-verified resolved**:

- **COMMON-06** — `recommendationId` is admitted for `buy_machine` via `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (lines 1365–1375), with the snake_case alias normalized; the handler consumes a persisted, unexpired, matching recommendation (`tools/registry/machinery.ts`, lines 999–1045).
- **COMMON-08** — lay-up is no longer a silent Night no-op: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (lines 1517–1745) is provider-visible, returns `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, `PREVIEW_ONLY` and posts one balanced 8,500¢ ledger line (lines 1642–1658). `unlay_machine` (line 1754) and `draw_machine_from_layup` (line 1887) are the non-destructive reversals.
- **Invariants only at effect/tick boundaries** — `src/farmbench/runner/dispatcher.ts` calls `assertStateInvariants(nextState)` on post-invoke state (line 1620), in addition to `runTick`'s summary/full checks (`tick.ts`, lines 109–118).
- **F-EQ-02 (odometer realism-only)** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` (lines 2361–2386) is called unconditionally every phase (line 671) in all rulesets.
- **COMMON-03 alias, post-call invariants and BELOW_STONE_CEILING** — all present: alias expansion in `providerVisibleTools`/`exportToolSchemas`, post-call invariants as above, and the live stone-ceiling refusal in `registry-work-orders.ts` (lines 951–963).
- **ST-COLD-CAP (prior target-folder finding, "no annual cap")** — resolved: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts` line 1609) is enforced in `applyMachineColdExposure` (`machinery-system.ts` line 2643), with per-machine `coldExposureCount` reset by year (lines 2639–2642) and decay `1/(1+0.25n)` floored at 0.1 (lines 2645–2648). `machineColdExposureLossPct` still caps each night at 8% (`machinery.ts` lines 1615–1632).
- **ST-QUALITY-SEAM (prior target-folder finding, "dockage only")** — materially advanced but not closed: zoned/whole-field stone removal persists `stoneLoad`, and settled potato grade now reads it through the bruise ceiling (`crop-quality.ts` lines 899–919, 977–990). The remaining blight/storability half is tracked as **STONE-01** above.
- **STONE-02** — stale as the prompt notes: undefined `stoneLoad` normalizes to 0 and is refused below the ceiling, and observation omits `stoneLoad` rather than inventing one.

Back to the [pack index](README.md).

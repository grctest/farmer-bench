# Findings and fixes — skid loader pallet forks (`skid_loader_forks`)

Ranked **Critical / High / Medium / Low**. Every finding names the exact current file/symbol to change and a paired positive and negative regression scenario. All findings below are **open** in current source and **source-verified**; none was runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FRK-CONSTRUCT-GAIN | Critical | Open | Construct completion grants a flat 10 condition points regardless of work performed (EQ-C1) |
| FRK-SUBTASK-GATE | High | Open | Per-attachment construct suitability/overload/operator gate never fires on tool-created construct orders |
| FRK-USED-NAV | Medium | Open | Used forks bought for 82,500¢ mint ~35,888¢ NAV |
| FRK-ECONOMICS | Medium | Open | Forks entity economics not evidenced (FRK-03) |
| FRK-LIEN-HINT | Low | Open | Machine sale/auction lien refusal hard-codes `release_lien` before payoff |

---

## FRK-CONSTRUCT-GAIN — Critical (open)

**Claim.** Every completed construct order on a structure or infrastructure asset restores exactly `CONSTRUCT_CONDITION_GAIN_PCT = 10` condition points, independent of hours, fuel, load, attachment or structure size. The same gain comes from a minimal order and a long loaded one; there is no priced "work performed" variable.

**Evidence (source-verified).** `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT = 10` (line 111); `#applyStructureConstruction` (line 1540–1608) uses `gain = clamp(input.conditionGain, 0, 100)` and adds it once; `#applyInfrastructureConstruction` (line 1066–1152) adds the same constant to `conditionPct`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (line 864–894) stamps `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` from a constant and ignores caller `conditionGain`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (line 1605–1613) is the live Night/scheduler completion caller (`scheduler/index.ts:2616`). Idempotency on `lastConstructWorkOrderId` is correct; the defect is that the gain is unpriced.

**Fix.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` and `#applyInfrastructureConstruction`: accept a persisted, engine-derived `workDone` measure (e.g. `order.hoursWorked × attachment construct work rate / structure size`, all from state/catalog) and compute `conditionGainApplied = clamp(priceConstructGain(workDone), 0, CONSTRUCT_CONDITION_GAIN_PCT_MAX)`; keep `lastConstructWorkOrderId` idempotency and keep the caller-supplied `conditionGain` ignored. Update `CONSTRUCT_CONDITION_GAIN_PCT` to a published maximum/basis pair in `lat.md/machinery-labor.md` and `land-water.md` during a docs pass (not in this audit).

**Regression scenarios.**
- **Positive:** two completed construct orders with different persisted hours/passes on the same structure restore different, work-proportional condition/resale increments, both ≤ published cap; replaying either id adds nothing.
- **Negative:** a zero-hour/zero-work construct order restores 0 points; a caller `conditionGain: 90` is still ignored and echoed in `ignoredArgs`.

---

## FRK-SUBTASK-GATE — High (open)

**Claim.** The loader-specific construct gate in `machineCapabilityVerdict` — attachment suitability (`skid_loader_forks` = lift/carry only), overload (`ratedLoadT` 1.0), tip hazard and operator-safety certification — is guarded by `constructEffect?.subTask !== undefined`, but no public tool ever writes `subTask` into a construct order's `effectData`. A construct job that names no `requiredAttachmentId` can therefore bind forks to a grade/dig job; the catalog suitability table is advertised but dead at activation/completion.

**Evidence (source-verified).** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 435–519 (`constructEffect?.subTask !== undefined` at 438, `constructAttachmentGate` at 447, `loaderOverloadWearUpliftPct`/`loaderTipHazardPct`/`loaderOperatorSafetyGate` at 470–517). `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` lines 886–894 builds `construct_structure` with only `kind`, `structureId`, `conditionGain`, `requiredAttachmentId`, `attachmentKind` — no `subTask`. `src/farmbench/tools/registry/scheduler.ts#start_work_order` schema (line 348–353) declares no `subTask`. `effectData.subTask` is declared in `engine/scheduler/work-orders.ts:367` but has no writer anywhere in `src/farmbench/tools/**`. The configure path does run the gate only when the caller passes `subTask` to `configure_machine` (`machinery-configure.ts:193–198, 348–379`). `ATTACHMENT_CONSTRUCT_SUITABILITY` (`application-constraints.ts:1972–1979`) and `WRONG_ATTACHMENT_CODE` (line 1962) are therefore unreachable from an order.

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`: accept `subTask`/`sub_task` (validated against `CONSTRUCT_SUB_TASKS`) and persist it on `construct_structure` `effectData`; add `subTask` to `src/farmbench/tools/registry/scheduler.ts#start_work_order` `inputSchema` and to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; optionally derive `subTask` from `requiredAttachmentId` catalog suitability when omitted. Keep `WRONG_ATTACHMENT`/`LOADER_OVERLOAD` with `enablingTool: configure_machine` and the `misuseOverride` +25% priced path already implemented in `application-constraints.ts#constructAttachmentGate`.

**Regression scenarios.**
- **Positive:** a construct order with `subTask: 'grade'` bound to `skid_loader_forks` is refused at activation with `WRONG_ATTACHMENT` (`enablingTool: configure_machine`) and no state change; `subTask: 'lift'` is allowed and the overload/tip/operator gates evaluate from persisted load and crew.
- **Negative:** an overload `actualLoadT > 1.0` on forks is refused `LOADER_OVERLOAD`, and an untrained operator is refused `LOADER_TRAINING_REQUIRED` with `enablingTool: train_worker`.

---

## FRK-USED-NAV — Medium (open)

**Claim.** A used `skid_loader_forks` costs 82,500¢ but is minted with `fullConditionValueCents = purchase_price_cents = 165,000`, condition 58 and 2,000 h, so its initial `resaleValueCents`/NAV is ~35,888¢ — roughly 56% of the cash paid vanishes on acquisition.

**Evidence (source-verified arithmetic).** `src/farmbench/tools/registry/machinery.ts#buy_machine` lines 1162–1196 (`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`, `USED_MACHINE_CONDITION = 58`, `engineHours = 2000`, resale via `realisticResaleValueCents`); `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 580–595) and `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (line 1897); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (line 122–137) with `wear = min(0.6, hours/5000) = 0.4`, `aging = min(0.4, years×0.05) = 0.1`; `src/farmbench/engine/scoring.ts` line 780–783 sums machine resale into NAV. Calculation: `165000 × 0.58 × (1−0.4−0.1) × 0.75 = 35,887.5 → 35,888¢`.

**Fix.** `src/farmbench/engine/machinery.ts#buy_machine` (registry `machinery.ts:1162–1196`): stamp a used unit's `fullConditionValueCents` from the *published used-price basis* (82,500¢) rather than the new price, or add an explicit `acquisitionBasisCents` seam so `realisticResaleValueCents` applies hours/age/haircut once against the price actually paid; keep the used condition and hours (they are published). Reconcile so the NAV delta of a used purchase is the published used haircut only, not a second condition+age+haircut stack.

**Regression scenarios.**
- **Positive:** buying a used forks unit for 82,500¢ and immediately selling it via `sell_machine` yields a loss no greater than the single published used-sale haircut plus commission/transport; NAV after purchase matches the published used basis.
- **Negative:** a used purchase cannot mint NAV above cash paid, and a new-vs-used comparison shows only the published 50% used discount plus stated condition/hours effects — no unexplained ~56% drop.

---

## FRK-ECONOMICS — Medium (open)

**Claim.** There is no source-evidenced profitable entity loop for `skid_loader_forks`: construct completion produces condition/resale uplift but no cash revenue, the gain is flat (FRK-CONSTRUCT-GAIN), used purchase destroys NAV (FRK-USED-NAV), and no fixed-seed 365-day run prices forks-driven construction against price, fuel, service, repair and resale. Generic reference-year profitability on seed 3 is not entity evidence.

**Evidence (source-verified structure, committed-artifact for reference).** `applyStructureConstruction` posts no ledger revenue (infrastructure-assets.ts:1540–1608); `createOperationWorkOrder` ignores caller `conditionGain` (registry-work-orders.ts:845–848); `docs/reference/scripted-year-baseline.json` is a persona-lens artifact, not a forks path. No runtime probe was performed.

**Fix.** Add a priced construct-settlement seam keyed to persisted work (paired with FRK-CONSTRUCT-GAIN) and a dedicated fixed-seed lens/driver that buys or leases `skid_loader_forks`, completes construct jobs, services/resells it and reports cash and NAV deltas; publish the result in `docs/reference/` through the sanctioned script. Report technical support and economics separately as this pack does.

**Regression scenarios.**
- **Positive:** on a named fixed seed, a forks-driven season produces a positive cash/NAV delta attributable to priced construct work, with terminal hash recorded.
- **Negative:** a no-op season with the same opening and seed produces zero forks-attributable delta; any claimed profit must not come from a caller-supplied price or gain.

---

## FRK-LIEN-HINT — Low (open)

**Claim.** `lienSaleGuard` correctly derives `enablingTool: 'pay_off_lien'` until a payoff is posted, then `'release_lien'` (`lender.ts#lienSaleDecision` line 856–870), but `sell_machine` and `settle_machine_auction` hard-code `enablingTool: 'release_lien'` in their `SALE_REQUIRES_LIEN_RELEASE` refusal, pointing the agent at a tool that cannot release an un-paid-off pledge.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#sell_machine` line 1489–1503; `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` line 192–206; `src/farmbench/engine/lender.ts#lienSaleGuard/#lienSaleDecision` line 844–870.

**Fix.** In both handlers, replace `enablingTool: 'release_lien'` with `enablingTool: lien.enablingTool ?? 'pay_off_lien'`; optionally add `payoffReady` from `lienSaleStatusForLot` to the refusal data so the agent sees which branch applies.

**Regression scenarios.**
- **Positive:** a pledged forks machine with no payoff is refused with `enablingTool: pay_off_lien`; after `pay_off_lien` the same sale is refused with `release_lien`, and after `release_lien` it sells.
- **Negative:** an unpledged forks machine is never blocked, and a rejected sale mutates no cash or machine state.

---

## Resolved since prior audit (verified in current source; not re-reported as open)

These were listed as resolved by the prompt's post-remediation notes and were re-checked against current source during this audit:

- **COMMON-06** — `recommendationId` is admitted for `buy_machine`: `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (line 1367–1373) merged by `#fallbackArgKeysFor` (line 1401–1410); handler validates it at `machinery.ts:999–1045`.
- **COMMON-08** — lay-up is no longer a silent Night no-op: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (line 1517+) is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`MACHINE_BUSY` codes and one balanced 8,500¢ ledger posting (`MACHINE_LAY_UP_COST_CENTS = 8_500`).
- **Invariants at effect/tick boundaries** — `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on post-invoke state (line 1618–1626).
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase (called at line 671), not only in the realism ruleset.
- **FRK-01** — attachment selectors reach the construct gate: `machineCapabilityVerdict` (machine-capability.ts:385–424) enforces `requiredAttachmentId`/`attachmentKind` with `IMPLEMENT_INCOMPATIBLE` + enabling tools; both keys are in `start_work_order`'s schema (scheduler.ts:349–352).
- **FRK-DOC repair-basis drift** — repair/resale share one basis: `machinery.ts#fullConditionValueCents` (line 501), `#resaleValueAtCondition` (line 506), `#withRecomputedResale` (line 561), `#dealerRepairQuoteCents` (line 1062) and `machineRepairQuote` (line 1129).
- **FRK-02 (historical "configure-before-bind refused")** — current source contradicts the historical claim: `configure_machine` explicitly advertises "a single-capability attachment may be configured before a work order is bound" (`machinery-configure.ts:153`), resolves the attachment from owned state without requiring a live order (line 205–217, 250–277), and returns `plannedOnly: true` when no order exists (line 852–854) while still stamping `attachmentId`. Not re-reported as open; the remaining related gap is FRK-SUBTASK-GATE above.

Back to the [pack index](README.md).

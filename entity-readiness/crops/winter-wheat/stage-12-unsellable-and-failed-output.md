# Stage 12 — Unsellable and failed output

**Verdict: Partially functional.** Severe-moisture rejection, sample-grade downgrades, contract fallback (for contract-gated crops), mycotoxin holds and invariant guards work; a rejected lot is not minted into cash. The wheat-specific failures are the missing sprout-damage failure mode, the absent wheat contract fallback, and no explicit handling of an un-vernalized stand that never reaches harvest.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Lot fails the 16% severe-moisture gate with an enabling tool, no cash mint | `markets-tool-sell-spot.ts:304-327` (`ELEVATOR_REJECTED`, `enablingTool: manage_storage/dry_batch`) | source-verified | Observable + recoverable | pass |
| Sample grade on mycotoxin/DON suspicion | `markets-tool-sell-spot.ts:381-393` (`mycotoxinRiskIndex >= 50 → 'sample'`), `GRADE_DISCOUNTS.sample = 0.15` | source-verified | Effective | pass |
| Sample grade on sprout damage | no sprout symbol in `src/` | source-verified | Effective | **fail** (WW-04) |
| Contract lost on quality failure / fallback factor 0.8 when no buyer | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:820`, `crop-completion.ts:950-955`; wheat is not in `CONTRACT_GATED_CROPS`, so fallback never applies to wheat | source-verified | Effective | partial (WW-06) |
| Elevator rejection / spot haircut / drying or reconditioning path | severe gate + `manage_storage dry_batch`; `grainGradeAfterDrying` regrades | source-verified | Observable + recoverable | pass |
| `contractSettlementMode`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, `assertStateInvariants` prevent a rejected lot becoming cash or a graded lot being sold twice | `timing-curves.ts#contractSettlementMode:815`, `drying.ts:565`, `crop-quality.ts:900`, `state/invariants.ts`, `markets.ts#sellSpotLot:654` decrements lot by id | source-verified | Settled+durable | pass |
| Residue-test / traceability holds | `specialty-contracts.ts#specialtyIdentityGates:760`, `food-safety.ts`, `sample_lot`; IP holds apply to specialty programmes, not wheat (no wheat programme) | source-verified | Executed | partial |
| Failed/un-vernalized crop that never reaches harvest handled without phantom grain or straw lot | `phenology.ts:344` short-circuits a `failed` stand; no wheat-specific vernalization failure state or notice; `year_offset=1` means no harvest lot is produced in the default 365-day horizon at all (WW-01) | source-verified | Settled+durable | partial (WW-01, WW-02) |

## Full trace

**Public tool/action + exact schema.** `sell_spot` with `lotId`/`cropId`/`quantity`/`deliveryDest`; `manage_storage action=dry_batch|bin_entry|aerate`; `sample_lot` (residue/traceability); `claim_crop_loss` / `file_crop_loss` (`registry/insurance.ts:152`) for prevented planting. `activate_work_order` is the recovery enabling tool for blocked work. (source-verified)

**Registration/availability predicate.** One entry per tool; `TOOL_REGISTRY` uniqueness at `registry.ts:432-441`; `providerVisibleTools():520`; `availableToolsForState():498-504`. No hidden state hides `manage_storage` or `sell_spot`. (source-verified)

**Handler.** `markets-tool-sell-spot.ts#sellSpotTool.invoke:288-509` applies the severe gate before settlement; `registry/storage.ts#storageToolEntries` handles drying; `crop-completion.ts#applyCropWorkOrderCompletion` handles failed stands via the phenology `failed` stage. (source-verified)

**Engine mutation.** Rejection returns unchanged `state` with a specific code; drying rewrites lot moisture/grade/value; `sellSpotLot` decrements the lot by id; a `failed` stand is not harvested into inventory. (source-verified)

**Scheduler/Night caller.** `market-system.ts#createMarketSystem` Night pass ages/spoils but never mints cash; `scheduler/index.ts#runScheduler` leaves rejected orders non-terminal with recovery notices. (source-verified)

**Persisted state + invariants.** `assertStateInvariants` validates lot IDs, wet clocks, storage, non-negative integer quantities and balanced ledger; `sellSpotLot` idempotency prevents double-sale. (source-verified)

**Observation/alert.** Rejections carry `code`, `reason`, `severeMoistureGatePct`, `enablingTool` and `action`/`targetMoisturePct` (`markets-tool-sell-spot.ts:313-326`) and are non-destructive. (source-verified)

**Ledger/NAV settlement.** No ledger entry on rejection; cash posts only after `sellSpotLot` succeeds; standing-crop NAV for a failed stand flows through `growingCropValueCents` (which reads `cumulativeQuality`, not a sprout flag). (source-verified)

**Exact source symbols.** `markets-tool-sell-spot.ts:304-327,381-432`; `timing-curves.ts#contractSettlementMode:815`, `#CONTRACT_FALLBACK_FACTOR:820`, `#CONTRACT_GATED_CROPS:808`; `drying.ts#mycotoxinRiskIndex:565`; `crop-quality.ts#grainGradeAfterStorageDays:900`, `#fusariumTimingAdjustment:785`; `phenology.ts:344`; `state/invariants.ts`; `specialty-contracts.ts#specialtyIdentityGates:760`. (source-verified)

**Findings touching this stage.** WW-01 (Critical), WW-02 (High), WW-04 (High), WW-06 (Medium). See `findings-and-fixes.md`.

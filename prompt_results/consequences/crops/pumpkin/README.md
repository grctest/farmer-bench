# Consequence audit — pumpkin

Audit of `prompts/consequences/crops/09-pumpkin.md` against the current tree on 2026-12-29. This pass is source-first; no runtime probe, test, lint, typecheck or `lat check` was executed.

## Run identity

| Setting | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for replay checks) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` (catalog lease + opening strip zones per field); field id is read from persisted state (dynamic). Opening NAV is read from `computeNav` and was **not re-probed** |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Realism mode | not used; the prompted consequences do not require `realism_v1` zone/grid frost or humidity seams |

Dynamic ids are always taken from state: the pumpkin stand is the field's `cropStand` (or a zone `cropStand`), not the catalog id; lots are persisted inventory ids; work orders are persisted ids.

## Evidence classes

- **source-verified** — read directly from the current `src/` tree; every material claim below carries this class unless marked otherwise.
- **committed-artifact** — catalog JSON and `lat.md/` implementation map treated as committed truth.
- **runtime-probed** — none in this pass.
- **historical** — prior `prompt_results/` material; used only as a lead, never as current proof.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The pumpkin identity, planting-date fitness, 12 °C cold-seedbed warning/zero-yield gate, 1,100 GDD maturity, named frost injury, hand-harvest labour definition, cool-holding temperature/RH Night decay, specialty/direct sale pricing and year-boundary unharvested marker are reachable and stateful. Several prompted consequences are dead, missed or bypassable on the default path: the hand-harvest crew gate is skipped on the zoned harvest path that every opening field uses; rough hand-handling has no caller; the Oct 1–20 harvest window is advisory only; the `immature` grade is unreachable; produce holding decay caps at 14 days with no holding alert; and a refused/rotted lot can be re-graded through `process_harvest_lot`.
- **Economic result: Partially functional (source-derived).** Grade discounts, chilling/rot discounts, holding decay and specialty settlement consume persisted lot state, but `fresh_pumpkin` pays its premium on any vacuous-gate lot (including chilled/immature), and the strict `no_contract` gate conflicts with the 0.8 harvest fallback. No runtime probe was authorised to confirm terminal NAV.

## Coverage matrix

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Pumpkin stand `pumpkin` | Planting-date fitness, 12 C soil gate, frost kill, harvest bruise, frost-injury grade/value | GDD shortfall, frost 4%/night (cap 40), holding decay to 14 days, grade ceiling B/C | Own stand pollination/hive only; no neighbour crop stand | Stand, field history, unharvested marker (whole-field only; zone gap) | Cold seedbed warning, frost/handling/bloom/water alerts; missing planting/harvest/holding deadlines for bare fields | Replant (re-seed), terminate, frost-override harvest, re-cool via hold_produce | `settledLotPriceCents` + `GRADE_DISCOUNTS`; `NO_CONTRACT`; post-harvest laundering | Cash/crop_sales once; no receivable; NAV lower; no silent reset |
| Adjacent field stand (dynamic) | **Not implemented** | **Not implemented** | Bloom drift reaches apiary colonies/community, not the neighbour stand; no shared-holding rot | No neighbour crop damage to persist | `crop:bloom_drift` and community drift complaints; no neighbour crop alert | None (no damage to repair) | No neighbour valuation effect | No neighbour ledger/NAV effect |
| Specialty/direct buyers `processor`, `food_hub`, `direct_csa` | `food_hub`/`direct_csa` list pumpkin; no `processor` channel; specialty contracts carry vacuous identity gates | Grade/holding read at settlement; `fresh_pumpkin` premium not grade-gated | Shared channel capacity and buyer standing are state-wide; no cross-lot contamination | `signedSpecialtyContracts`, `settledLotIds`, ledger entries | `MISSING_DOCUMENT`, `UNKNOWN_CONTRACT`, `NO_CONTRACT` (names phantom `sign_forward_contract`); contract delivery deadline | Donation (sound lot) or paid disposal for refused lots | Same grade cap; `fresh_pumpkin` premium bypasses grade/chill truth; no pumpkin outlet refusal matrix | `postSpecialtySettlement` posts once; replay `ALREADY_SETTLED`; NAV aligns |
| Holding store (dynamic lot id) | `hold_produce` writes T/RH and initial storageQuality (no structure or cost) | `advanceStoredCropQuality` → `produceHoldingLoss`: base ≤0.22, chill/heat/dry/wet, `chillingPct` ≤30, grade `chilled`/`rotted`; base stops at 14 days | Per-lot only; no shared-lot rot | `storageQuality`, grade, value persist across rollover | `get_storage_status` holding-window row only; **no alert** | Re-cool with `hold_produce`; sort via `process_harvest_lot`; paid disposal | `settledLotPriceCents` grade discounts; unsound grade refuses; processing can launder | Holding loss reduces NAV directly; sale cash once; invariants check lot state |

## Gate verdicts

| Gate | Verdict | Report |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Findings at a glance

| Id | Severity | Finding |
|---|---|---|
| F-01 | Critical | `process_harvest_lot` can re-grade a refused/rotted/chilled lot and drop the unsound grade, `refusalReason` and `storageQuality`. |
| F-02 | High | `fresh_pumpkin` contract gates are vacuous; its 1 c/lb premium is paid on chilled/rotted/immature lots and documents are caller-filed strings. |
| F-03 | High | Pumpkin is strict `no_contract`, yet harvest books the 0.8 fallback; signed specialty contracts are invisible to harvest; the `no_contract` refusal names the phantom tool `sign_forward_contract`. |
| F-04 | High | Hand-harvest crew coverage is enforced only on the whole-field path; the default zoned harvest path skips it. |
| F-05 | High | Rough hand-handling (`handHarvestHandling='rough'`) has no caller; the reachable bruise path caps at 10% and maps to a 2% grain haircut instead of produce B/C. |
| F-06 | High | Pumpkin's Oct 1–20 harvest window is not enforced; late produce harvest pays no window loss. |
| F-07 | Medium | Produce-holding decay stops increasing after 14 days; no holding expiry/temperature alert exists. |
| F-08 | Medium | Pollination changes quantity/value only; harvest recomputes pollination from current weather instead of the persisted flowering factor. |
| F-09 | Medium | Bloom spray damages only the treated stand's value and apiary colonies; no neighbour crop loss or shared-holding rot propagation. |
| F-10 | Medium | No planting/harvest/holding deadlines or alerts for a bare pumpkin field; planting deadlines need a crop history/zone. |
| F-11 | Medium | The `immature` harvest grade is unreachable because harvest requires a mature stand. |
| F-12 | Medium | A zoned pumpkin stand left unharvested is not written into the year-boundary carry-over marker (zone path only). |
| F-13 | Low | `marketPriceUnit('pumpkin')` resolves `bu` while the pumpkin lot unit is `lb`; `marketPriceForLot` returns 0 and direct-channel capacity counts pounds as bushels. |
| F-14 | Low | No pumpkin feed/compost diversion or crop-insurance payout option; only sale, donation/disposal, or hold. |
| F-15 | Low | The generic `crop:frost` alert compares a percent `frostDamagePct` (0–100) to `0.2`, so a 0.2% injury reads as 20%. |
| F-16 | Low | `hold_produce` requires no holding structure and charges no cash or energy, so pumpkin cool holding is free. |

Full source anchors, fixes, and paired regressions are in [findings-and-fixes.md](findings-and-fixes.md).

## Coverage caveats

- **No runtime probe.** No fixed-seed dispatcher call, test, lint, typecheck, or `lat check` was run. All behavioural claims are source-derived; no terminal NAV or cash figure is asserted.
- **Prompt/source temperature difference.** The prompt describes a 10 °C planting soil gate; the live gate is 12 °C (`PLANTING_SLOPES.pumpkin.minSoilTempC = 12`; `plantingWindowsForCrop` publishes the 12 °C gate and explicitly notes the 10 °C figure is not the published gate).
- **Holding life.** The catalog publishes a 7–14 day `short_term_holding_hours` range; the live window consumer uses the 14-day max. The clock is live to 14 days, then the base loss caps (F-07).
- **Default zoned path.** `buildStartingState` materialises opening strip zones on every field, so `plant_field`/`harvest_field` take the zoned fan-out branches. Whole-field consequences that only exist on the legacy branch (notably the hand-harvest crew gate, F-04) are therefore not the default path.
- **Prior reports.** The prior pass (2026-12-28) left 14 findings; none has been resolved in the current tree (see the "Resolved since prior audit" subsection in findings-and-fixes.md). There was no `prior/` or `probes/` directory.
- The extra legacy file `gate-08-valued-and-refused.md` is a pointer to the canonical gate-08 report.

## Report files

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- Gate reports 01–10 (linked above)

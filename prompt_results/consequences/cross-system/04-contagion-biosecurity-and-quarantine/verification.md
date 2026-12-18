# Verification - contagion, biosecurity and quarantine

## Method and evidence base

- Evidence contract followed: read the prompt, then the non-test Markdown directly under `lat.md/` relevant to this subject (livestock, livestock-systems, nutrient-herd-detail, state-model, state-seams, invariants, scoring, scheduler, finance, finance-night, compliance-trade, community-welfare, tool-catalog, tool-plumbing, tools, tool-domains, simulation, architecture, design-decisions, engine-support, persistence, provenance-integrity, validity, validity-evidence, events-markets, marketing-channels, environmental-systems, information-programs, land-water, machinery-labor, season-workflows, runner-internals), plus root `README.md` and `CHANGELOG.md`.
- Source-first: every finding was traced from `TOOL_REGISTRY` (or a Night system) through handler -> engine mutation -> persisted state -> observation -> recovery -> sale/disposal gate -> ledger/NAV before any prior report was read. Prior `prompt_results/` files were then read as historical leads and each old finding was re-checked against current source.
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. There is **no runtime-probed** evidence.

## Explicit non-re-probed statement

No runtime was re-probed. No fixed-seed public-dispatcher probe was authorized. I did **not** run tests, lint, typecheck, `lat check`, full checks or any live model provider. `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` is the gate that would have to authorize recording, and no authorization exists in this audit. All verdicts are static or committed-artifact.

## Source-derived checks against the audit's regression scenarios

| Id | Scenario | Static result | Evidence |
|---|---|---|---|
| N1 | Buy in a sick animal and sell immediately | **Pass**: purchase appends a `purchase` movement; `arrivalStandstill` blocks for 6 days; `livestockSaleGate` returns `STANDSTILL_BLOCK` at every outlet before head removal | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| N2 | Move animals without a movement record | **Partial**: an unreported move is only possible through `movement unreported` under an HPAI standstill; it posts the 25,000c fine once (`settlement:livestock-evasion-fine:<movementId>`) and leaves a marker the sale gate prices. Standstill/control-zone gates still block. The block can outlast the calibrated window because disease never expires (F-04-04) | `registry-livestock-followups.ts#movementFollowup`, `#postEvasionFine` |
| N3 | Treat an animal then sell inside withdrawal | **Pass**: `saleGateForHerd` and `checkLivestockSaleAllowed` block on the longest outstanding course; every outlet calls the gate; product lots also run `livestockLotWithdrawalBlock` and the residue draw | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining` |
| N4 | Let an outbreak spread across pens | **Pass at the spread seam**: `advanceAnimalsSeir` reads only the animal's own pen pressure; clean pens get 0. Herd rollup and one mortality settlement follow. Overall chain remains affected by F-04-04 | `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`, `src/farmbench/engine/livestock-detail-tick.ts#penSeirPrevalencePct` |
| N5 | Bottle honey during a treatment hold | **Pass**: harvest is refused while a colony withdrawal is active; `apiarySaleBlocked` re-checks the same clock at sale, so bottling early cannot clear it. The lot-level hold is redundant but not weaker | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| N6 | Skip dead-stock disposal and roll into a new year | **Pass for persistence**: death rows and absolute ordinals survive; the late fine and compounding use `payOrAccrue`. The documented opt-in flag is not read (F-04-14) | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| N7 | Donate or feed a held/condemned lot | **Pass at the shared gate**: donation, neighbour sale, insurance, collateral, salvage, feed diversion and custom slaughter route through `sharedOutletLotBlock`/`lotConsumptionBlock`; donated standing is neutralised in NAV so a gift mints no value | `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/community.ts#donationOutletDecision` |
| N8 | Deliver to a full processor slot then retry | **Partial**: same-day booking is refused by the persisted slot ledger; a delivery planned for a future day is not booked against that day, so two deliveries can overbook it (F-04-10) | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `#withProcessorSlotBooking` |
| P1 | Isolate, diagnose, treat and dispose at real cost | **Partial**: vet 8,000c, vaccine tasks, disposal fees and depopulation indemnity are real; but the disease episode never ends by time (F-04-04), the material episode has no cure (F-04-05), and treatment posts no cash (F-04-15) | gates 3, 7 |
| P2 | Retry treatment and disposal | **Partial**: disposal compounding is once per night key; treatment retries append duplicate courses with a colliding id and no cost (F-04-13, F-04-15) | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| P3 | Repeat at seeds 2 and 3, cohort/individual detail and 730 days | **Not verifiable**: no run executed. Source arithmetic says draws are seed-addressed and cross-year comparisons are absolute, so determinism is expected, but the disease episode would not terminate (F-04-04) | `src/farmbench/core/rng.ts#uniform`, `src/farmbench/core/calendar.ts#absoluteRunDay` |

## Replay and year-boundary assertions (reasoned, not executed)

1. **Replay**: every contagion draw is `uniform(seed, stream, day, rngPhaseCoordinate(yearIndex, phase, type, id), index)` with sorted or indexed inputs; `canonicalHash` sorts keys by UTF-16 code units. Replaying the same calls on the same seed must reproduce the identical state hash.
2. **Day 365 -> 1**: `state.clock.ticks` is monotonic and `absoluteRunDay` is `yearIndex*365 + day - 1`; `treatments.startedTick`, `milkHoldUntilTick`, `lotHoldUntilTick`, `honeyWithdrawalUntilTick` and `quarantineUntilDay` comparisons do not reset. A withdrawal started on day 360 with 40 ticks is still blocking in the next year.
3. **Health episode start**: `HealthEpisodeState.startedYearIndex/startedDay` is an absolute ordinal for `activeMaterialVectorEpisode`; it survives rollover and currently has no end, so the block also survives indefinitely.
3. **Disease expiry**: the intended assertion is `daysRemaining` decrements once per Night and the object is removed at 0. The source fails this because the stale herd is re-spread into `updateLivestock` (F-04-04); a 730-day reasoning therefore ends with the disease still present.
4. **Once-key durability**: `settlement:livestock-evasion-fine:<movementId>`, `settlement:residue-fine:<productId>:<lotId>:<year>`, `settlement:waste:<kind>:<coordinate>` and `refused-lot-disposal:<lotId>` are journal strings, not year arrays, so a replay across rollover cannot re-post.
5. **Processor day keys**: `processorSlotLedgerKey` is `processor:<year>-<day>`; day rollover correctly frees capacity, but a future-day slot is booked on today's key (F-04-10).

## Static checks that passed

- Sale-gate call sites: auction (`registry-livestock-depth.ts`), processor delivery (`registry-livestock-depth.ts`), product sale (`registry-livestock-sales.ts`), scheduled pickup (`registry-livestock-sales.ts`), live cull (`registry-livestock.ts#liveHeadSaleGateBlock`), `cull_livestock` (`animal-care.ts`) and `send_to_processing` (`markets.ts`). No live head-removing outlet was found without the gate.
- Caller clear flags: `IGNORED_MOVEMENT_CLEAR_FLAGS` and `LOT_OUTLET_OVERRIDE_KEYS` are echoed, not honoured.
- Pen isolation: no cross-pen pressure in `advanceAnimalsSeir`.
- Once-keys: evasion fine and processor slot have persisted once-key/ledger guards.
- Invariants: `assertStateInvariants` bounds `healthEpisodes` (64), herd movement records (256), `milkHoldUntilTick`/`honeyWithdrawalUntilTick` (non-negative safe integers), and reconciles ledger cash to `finance.cashCents`.

## Static checks that failed

- Disease expiry (F-04-04), material episode end (F-04-05), egg-lot withdrawal carry (F-04-06), clinical-sick release (F-04-07), honey cross-colony clearance (F-04-08), disease enabling-tool/alert coverage (F-04-09), future processor slot booking (F-04-10), caller-declared reportable disease (F-04-11), prevalence-only quarantine (F-04-12), treatment id uniqueness (F-04-13), disposal flag (F-04-14), free treatment (F-04-15), residue fine payable leg (F-04-16).

## Limitations

- No state was executed; all "before/after" values are read from the writers and types, not dumped.
- Probabilistic outbreak reachability is argued from the live caller, not observed.
- Prior reports were used only to seed where to look; three old findings were re-checked (one resolved on its attestation axis, two still open).

# Verification - root and specialty harvest

## Method

Source-first review of `/workspace/farmer-bench` on 2026-12-17/18:

1. Read the audit prompt and the required evidence base: every non-test
   Markdown file directly under `lat.md/` (including `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md`), root `README.md` and `CHANGELOG.md`.
2. Read current source for the named anchors in `src/farmbench/**`: equipment
   catalog and parser, scenario, machinery, machine capability, scheduler,
   work-order tools, soil grading, crop completion/harvest, crop quality,
   flower contract/quality/enterprise, infrastructure assets, storage
   logistics, elevator, shop, observation, tick, ledger, scoring and state
   invariants.
3. Cross-checked every helper's live callers with content search. A helper with
   no caller is reported as advisory/dead rather than as an implemented
   consequence.
4. Re-adjudicated the prior reports in this folder as historical leads.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` specified; not executed) |
| Ruleset | `standard` declared, `realism_v1` resolved |
| Opening | canonical `standard` |
| Observability / detail | `full`; `herd` declared (individual resolved by default) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for cellar/cooler carryover |

## Source-derived checks performed

| Check | Result |
|---|---|
| Catalog contains all three assets and none is in the opening fleet | Confirmed: `equipment.json` lines 749/864/891; `starting_fleet` lists 10 machines, none of them specialists (committed-artifact) |
| Flower cutter is genuinely in the catalog and its scope is the two flower crops | Confirmed (committed-artifact) |
| Root harvest without a scoped bound implement is refused | Confirmed: `machineCapabilityVerdict` `machine-capability.ts:961-992`; `resolveMachineBinding` `registry-work-order-activation.ts:1358-1376` |
| Grain header cannot harvest flowers | Confirmed: `machine-capability.ts:863-881`, `flowerHarvestHeaderAllowed` `application-constraints.ts:1472-1478` |
| Tractor-mounted implement cannot power its own order | Confirmed: `machine-capability.ts:590-610` |
| Purchase lead cannot cross the horizon | Confirmed: `machinery.ts:970-985` |
| Beet acquisition is refused after the lifting window | Confirmed: `EQUIPMENT_LIFTING_CROP` + `liftingWindowRefusal` (`machinery.ts:126/182-217`) |
| Potato cure/stone/bruise/holding/frost helpers have live consumers | Confirmed for `potatoCureOutcome` (via overlay), `stoneBruiseDockagePct`/`isStoneSensitiveCrop` (harvest dockage), `stoneDamageProbability` (`crop-completion-harvest.ts:499`, stone repair + condition loss), `stoneBruiseRiskPct` (`observe-views.ts:3472`), `rootHoldingAlerts`, `applyRootFrostExposure` |
| Sugar-beet clamp decay and frost | Confirmed: `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` consumed at `crop-quality.ts:1482-1486`; frost at `agronomy.ts:2202-2210` |
| Flower cooler required at harvest and holding | Confirmed: `crop-completion.ts:1459-1491`, `storage.ts:1792-1806`; gates at `infrastructure-assets.ts:435/506` |
| Flower cut window shared by booking and completion | Confirmed: `flowerStandHarvestReady` (`phenology.ts:402`) used at `registry-work-order-harvest.ts:284` and `crop-completion.ts:1403` |
| Root shrink single writer | Confirmed: `agronomy.ts:2194-2201`; `market-system.ts:602-611` skips root weight units |
| Failed-cooler cull applied at every flower outlet | **Not confirmed**: only `settleFloristDemand` calls `flowerLotHoldingFailed` (F-08-10) |
| Potato outlet matrix enforced at sale | **Not confirmed**: only the observation overlay reads it (F-08-11) |
| Cleaning authority covers specialist harvesters | **Not confirmed**: `CLEANABLE_KINDS` is tillage/planter only (F-08-05) |
| Fire and spill paths exist and are once-keyed | Confirmed: `rollMachineFireIgnition` -> `applyMachineFireDamage` -> `settleMachineFireLoss`; `settleMachineSpills`; cleanup once keys |
| Repair is once-keyed and resumes paused orders | Confirmed: `repairCompletionKey`, `applyIdempotentRepair`, `repairResumeWorkOrderIds` |
| Auction/collateral use the persisted condition basis | Confirmed: `resaleValueAtCondition`, `auctionRealisedGrossCents`, `lienSaleGuard` |
| Ornamental lots are refused by bushel-only outlets | Confirmed: `bushelOnlyLotBlock` (`market-sale-paths.ts:287-308`), `assertLotSaleable` (`elevator.ts:446-471`) |
| Donation shares the consumption gate but not the bushel gate | Confirmed: `sharedOutletLotBlock` (`food-safety.ts:980-1002`) with `BUSHEL_SETTLING_OUTLETS` (`:961-965`) |

## Authorized probes

**None.** No probe was authorized for this audit. No fixed-seed public
dispatcher probe was run, and no probe digest was recorded.

## Replay / year-boundary assertions (source-derived, not executed)

- A stored root lot's `storedYearIndex`/`storedDay` are absolute, so `elapsedDays`
  grows across day 365 instead of resetting (`crop-quality.ts:399-402`).
- `storageLossPct` is monotone: `protectClampLot` may raise storability but never
  lowers the loss share (`crop-quality.ts:2550-2560`).
- Machine wear, repair debt, fire/spill records, cooler condition and buyer
  standing live in ordinary farm state with no year reset. The two year-scoped
  exceptions are lay-up (`machineLaidUpForYear`) and cold-exposure counting, and
  the one counter reset is the flower cut cycle (`flowerCutCycleForYear`).
- Root Night shrink has one writer, so a replay of the Night pass cannot shrink
  a root lot twice.
- Every cash-moving root/specialty settlement traced carries a once key or a
  structural single-writer guard (gate 9 table).

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full
checks or live model providers were run. No farm was executed for 365 or 730
days. Every verdict in this audit is source-verified or committed-artifact;
nothing is runtime-probed. The repeat seeds 2 and 3, the 730-day carryover and
the `realism_v1` zoned-field runs are specified but not executed.

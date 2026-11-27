# Stage 6 — Per-domain seam matrix

## Question

For farm, livestock, apiary, bees, machinery, storage, manure and aquaculture, which domains have a validator, a visible opportunity and a night effect on the live path?

## Intended contract (docs)

`lat.md/state-model.md#Active domains`, `lat.md/invariants.md#Invariant hub`, `lat.md/tools.md#Observations` and `lat.md/scheduler.md#Standing night automations` jointly promise that a real optional domain is covered by the hub, discoverable through observations and acted on by the clock. This stage records the observed matrix.

## Matrix

Legend: **Yes** = live path exists and the seed-1 probe observed it; **Partial** = exists but only via a generic/advisory/asset-gated path; **No** = no live path found.

| Domain | Validator (`assertStateInvariants` chain) | Opportunity (`visibleProfitOpportunities`) | Night effect (`runNightAutomations`) |
|---|---|---|---|
| farm | **Yes** — `assertSoils`/`assertCropStands` (invariants.ts:128–129) | **Yes** — `crop`, relevance 30, always in top 8 | **Partial** — `irrigation_timer` rule proposes `irrigate_run` WO; `irrigation_controller` tunes pivot. Both require a separately created rule/asset; default executions `[]` |
| livestock | **Yes** — `assertLivestock`/`assertPoultryState` (116–117), plus `assertApiaryContracts` (119) | **Yes** — `herd`, `health`, `dairy`, `poultry`, `wool`, `bootstrap_herd` | **Partial** — `auto_feeder`, `robotic_milker`, `egg_collector`, `auto_scraper`, `ventilation_controller` assets execute on Nights, but only when bought; no domain-default effect |
| apiary | **Yes** — `assertApiaryContracts` (119) | **Yes** — `bees`, relevance 35 when `state.apiary.length > 0` | **No** — no asset kind or rule kind touches colonies/honey |
| bees | **Yes** — same apiary seam | **Yes** — same `bees` lever (domains `apiary`,`bees` are emitted together) | **No** — same as apiary |
| machinery | **Yes** — `assertMachineSeams` via `assertFoundationSeams` (144) + unique-id/non-negative sweeps | **Partial** — `bootstrap_machine` is availability-only (`cashCents > 0`) with relevance 0; never enters the top-8 observation | **No** — no asset/rule kind targets machinery |
| storage | **Yes** — `assertStorageAssignments` (122) + `assertBinPrepRecord` (342–366) | **Partial** — `storage` lever has default availability `true` and relevance 0; never surfaces even after adding a structure | **Partial** — `grain_dryer_controller` dries wet lots, but only if bought and powered; probe could not buy it at seed 1 after other assets |
| manure | **Yes** — `assertComplianceState` → `assertManureManagementPlanState`/`assertManureApplicationRecords` (124, 291–318) + `assertManureStorageState` (134) | **No** — no `manure` id in `PROFIT_OPPORTUNITIES` (47 ids) | **Partial** — `auto_scraper` mutates `herd.manureKg` (livestock seam), not the MMP/manure facility; active manure domain produced `nightExecutions: []` |
| aquaculture | **Yes** — `assertExpansionState` pond checks (`invariants-extra.ts:164-178`) | **Yes** — `pond`, relevance 25 when `ponds.length > 0`; observed entering top 8 | **No** — no asset/rule kind targets ponds |

## What works

- All eight real domains have validator coverage and none of the hub validators are skipped on activation (stage 3).
- Three domains (farm, livestock, aquaculture) plus apiary/bees have a genuinely domain-conditional opportunity that rotates into the observation on activation.
- The two tool-activatable new domains in the probe (apiary/bees, aquaculture) both gained a visible opportunity, so opportunity coverage is live for them.

## What is broken or missing for an AI agent

- Two domains (apiary/bees, machinery, aquaculture counted as three logical domains) have **no night effect at all** — stored in `activeDomains`, shown in `domains`, but invisible to `runNightAutomations`.
- One domain (manure) has **no opportunity at all** and cannot even be activated through tools at seed 1.
- Two domains (machinery, storage) have only **advisory levers** that the ranked observation never shows.
- No domain has a night effect by default; coverage depends on an unhinted capital purchase.

## Fix

1. Apply the targeted fixes in stages 4 and 5 so every real domain has all three seams.
2. Turn this matrix into a live contract: add a `DOMAIN_SEAM_COVERAGE` map in `src/farmbench/engine/active-domains.ts` (or a new `domain-coverage.ts`) that declares validator/opportunity/night-effect symbols per domain, and add a unit test asserting every `activeDomains` entry appears in that map with all three seams non-empty.
3. Publish the map through the stage-1 `domainCoverage` observation view so the agent sees the matrix rather than a bare domain list.

## Evidence citations

Per-cell source symbols are cited in stages 3–5; aggregate probe evidence: `probe-activation.json` (`snapshots`, `leverIds`), `probe-night.json` (`assetKinds`, `ruleKinds`, `noSetupExecutions`, `withAssetsExecutions`), `probe-manure-observe.json` (`injectedDomains`, `nightExecutions`, `injectedHasManureOpportunity`). Documentation anchors: `lat.md/state-model.md#Active domains`, `lat.md/invariants.md#Invariant hub`, `lat.md/tools.md#Observations`, `lat.md/scheduler.md#Standing night automations`, `lat.md/environmental-systems.md#Manure management`, `lat.md/livestock-systems.md#Routine procedures` (aquaculture).

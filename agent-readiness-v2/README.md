# Agent readiness review v2 — scenario audits

This folder holds the **re-run** of the 26 persona-scoped readiness prompts in [`../prompts/`](../prompts/). Each audit asks whether **one narrow farmer strategy** works end-to-end through FarmBench's public tool surface over a 365-day season, using a fixed seed and no live model provider.

This is deliberately a fresh analysis, not a copy of [`../agent-readiness/`](../agent-readiness/). The v1 audits predate seven remediation passes documented in `agent-readiness/implementation-status.md`; v2 re-derives every finding from the current docs, source, and seed-1 dispatcher probes, marks which v1 findings are now FIXED, and records newly discovered defects.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`).
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn the post-v1 state, then read the v1 persona folder for reference only.
3. Adopt the persona and drive `createRun({seed:'1'})` → `createSession` → `invokeTool` through the public dispatcher (no live provider); advance phases with `end_phase`/`end_day`.
4. For every stage: verify each action is **exposed** (registered, provider-visible, schema-valid), **reachable** (phase/predicates/prerequisites/capacity), and **functional** (real state mutation and settlement, not a no-op).
5. Verify each claim against current source (`src/<path>:<line>` / `#<symbol>`); re-check v1 line numbers rather than trusting them.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>`.

## Cross-cutting state in v2

**FIXED since v1 and re-verified:** provider schema fallbacks; owner-only night passes (`runNightDomainPasses`); duplicate-notice and invariant crashes (`uniqueNoticeId`, quality clamps, genetics cap, crop shrink quantization); caller-trusted money paths for crop insurance, `send_to_processing` payout/withdrawal, ancillary-income caps, co-op equity, and 10-day micro-interest; work-order binding/queueing/repair auto-resume and state-derived capacity; observation opportunities with labels/prerequisites and named deadlines; prompt guidance and transcript caps; extended grade table settling premiums to cash; value-added finished-good loop; co-op settlement/reputation/capital-call/roll tools; crew supervision (foremen, `reviewThreshold`, `managerId` grading); regenerative N credits/tillage/biochar; producer seams (per-product units, `process_livestock` cull/meat lots, perennial NAV + harvest tools, root storability); hidden-truth leak fix (`get_advice`, `scout_field`); machinery NAV basis; harvest yield from potential × quality.

**Still open across many personas:** fixed-cost/yield calibration (reference loses ~$50k on every seed, no profitability floor); `irrigate_field`/`buy_water_right` commit an irrigation year without a day and fail the water-date invariant on the next tick; `collect` shares one `productUnits` pool per species; `hoof_trim` sessions cannot be completed; co-op night-path capital calls only update `capitalCallCents`; `record_farm_plan` refuses re-filing after a pivot; `autoResumeDecision` has no caller and no resume tool; scoring has no NAV bucket for automation/sensor capital; the four-item opportunity slice never rotates. **Note:** the grain-sale fix claimed in `implementation-status.md` (F2, `dry_batch` + `scheduleHaul` in the scripted driver) is **not present in the current tree** — `src/farmbench/runner/scripted.ts` still calls `sell_spot` without hauling, so the reference books zero crop revenue. Aquaculture appears untouched by all seven remediation passes.

**New critical defects found in v2:** uncapped `claim_non_crop_loss` payout (`registry/insurance.ts#claim_non_crop_loss`), caller-seeded negotiated-price mint via `open_negotiation.fairPriceCents` (`registry/advanced-systems.ts`), HTA/basis/min-price contracts failing `assertStateInvariants`, force-majeure claims writing invalid contract state and trusting caller evidence, `manage_sprayer clean` throwing in `snapshot()`, `store_root_crop` unit mismatch (t lot into cwt structure), and `processHarvestLot` zeroing its source lot without minting a graded one.

## Scenario index

| # | Scenario | v2 bottom line (current state) |
|---|---|---|
| 01 | [chicken-farmer](chicken-farmer/README.md) | Poultry loop now end-to-end operable (v1 criticals FIXED); egg-pool nightly decay, pullets laying during rearing, housing/discoverability drift, and unprofitability remain. |
| 02 | [cow-farmer](cow-farmer/README.md) | No longer run-killed (forage crash, sale aliases, schemas FIXED); cow-calf loop, dairy economics, observability and profit still broken (~−$9.7k seed 1). |
| 03 | [crops-only-farmer](crops-only-farmer/README.md) | Crash/exploit findings FIXED; still not end-to-end playable — `irrigate_field` crashes, seed 1 −$90.4k, scripted grain sale still rejected. |
| 04 | [solo-diy-farmer](solo-diy-farmer/README.md) | No-hire loop reachable and structural defects FIXED; injury robustness and profit fail (zero crop revenue, all seeds lose ~$50k). |
| 05 | [large-crew-multi-foreman-farmer](large-crew-multi-foreman-farmer/README.md) | Multi-foreman loop works end-to-end; CF-1/2/3/4/6 + observation FIXED; residuals CF-5/7–11 plus 3 new findings. |
| 06 | [honey-farmer](honey-farmer/README.md) | Apiary loop mechanically functional (HF-1/3/7/9/12 FIXED); stand-plan dead end, dead constants, no apiary observations, 4-item opportunity cap hides the bees lever. |
| 07 | [greenhouse-specialty-crop-farmer](greenhouse-specialty-crop-farmer/README.md) | Crash-free on owner-only farms (climate loop, quality crash FIXED); `processHarvestLot` zeroes the lot so no processed lot is sellable; uncalibrated. |
| 08 | [precision-agronomy-farmer](precision-agronomy-farmer/README.md) | Integrity FIXED (truth stripped, scout noise, 200-name cap); `variable_rate_apply` fails under `standard`, zero management zones, VRI averaged, information spending nets negative. |
| 09 | [certified-organic-ecosystem-farmer](certified-organic-ecosystem-farmer/README.md) | Loop reaches real settlement (premium, credits, EQIP); 3-year organic transition, FSA spot-check, ARC+PLC double election, dead helpers and unwired ops-log remain. |
| 10 | [value-added-direct-marketing-farmer](value-added-direct-marketing-farmer/README.md) | Finished-good loop works end-to-end (F-01–04/07/09 FIXED); canning/freezing lack a raw producer, 50% line-capital NAV write-down, `processHarvestLot` zeroing, ~−$54k. |
| 11 | [land-expansion-leasing-farmer](land-expansion-leasing-farmer/README.md) | Capacity, micro-interest, notices and NAV FIXED; water-rights tick crash, auction `HARNESS_ERROR`, inert underwriting/covenants, unprofitable. |
| 12 | [small-ruminant-sheep-lamb-farmer](small-ruminant-sheep-lamb-farmer/README.md) | All five v1 S1 blockers FIXED; hoof-trim dead end, guardian-dog chore, grazing gates, inverted stocking sign, thin orientation, uncalibrated. |
| 13 | [swine-pork-farmer](swine-pork-farmer/README.md) | Live-hog sale operable (F1/2/4/8 FIXED); phantom `fodder-roots`, curing dead end, species drift, beef-rate manure, unprofitable, prompt/tool mismatches. |
| 14 | [aquaculture-fish-pond-farmer](aquaculture-fish-pond-farmer/README.md) | Every v1 finding still open — remediation skipped fish; undiscoverable enterprise, no status/health tools, duplicate lot ids, non-catalog prices, 50% NAV haircut. |
| 15 | [adaptive-strategy-switching-farmer](adaptive-strategy-switching-farmer/README.md) | Opportunities FIXED; plan re-file lock, dead `autoResumeDecision`, missing NAV bucket still open; top-4 opportunity slice never rotates, resume tool caller-trusting. |
| 16 | [risk-first-insurance-farmer](risk-first-insurance-farmer/README.md) | Four money faucets FIXED; NEW Critical uncapped `claim_non_crop_loss`; upkeep completion, Dec 10 cutoff, notice flood, dead insolvency helpers. |
| 17 | [perennial-orchard-vineyard-farmer](perennial-orchard-vineyard-farmer/README.md) | Blocks NAV-bearing and harvest mints a graded lot (Wave B FIXED); bearing age exceeds 365 days, minted lot unsellable (no fruit quote/channel). |
| 18 | [diversified-ancillary-income-farmer](diversified-ancillary-income-farmer/README.md) | DA-2/3 FIXED; agritourism gate reads the wrong policy, diversified levers pushed out of the 4-slot observation; seed 1 profitable via ancillary income only. |
| 19 | [integrated-two-enterprise-farmer](integrated-two-enterprise-farmer/README.md) | Schemas/capacity/honey premium/lots/crop sale FIXED; night-automation clobber, beef manure `UNSUPPORTED`, forage→ration and pollination seams, unprofitable. |
| 20 | [pure-tenant-farmer](pure-tenant-farmer/README.md) | Rent settlement, notices/renewal and owner activation FIXED; landless `create_lease`, zero-rent Night crash, double-charge, NAV omits rent, 0/3 profitable. |
| 21 | [coop-hedging-farmer](coop-hedging-farmer/README.md) | Most v1 FIXED; NEW Criticals: negotiated-price mint via caller `fairPriceCents`, HTA/basis contract invariant crash, force-majeure invalid state. |
| 22 | [regenerative-no-till-cover-crop-farmer](regenerative-no-till-cover-crop-farmer/README.md) | RN-1/2/5/6/8/11/12 FIXED; no regenerative observation, unprofitable (zero crop revenue), NEW per-tick N credit inflating soil ~90×. |
| 23 | [forage-hay-enterprise-farmer](forage-hay-enterprise-farmer/README.md) | Owner-only curing/lever/schema FIXED; `NO_CAPABLE_EQUIPMENT` blocks orders, no hay sale/feed path, cuts settle as failed, uncalibrated. |
| 24 | [root-crop-storage-farmer](root-crop-storage-farmer/README.md) | Most v1 FIXED; a real potato loop nets +6.6M¢; NEW Critical `store_root_crop` t→cwt unit-mismatch tick crash, zero-yield cold seedbed. |
| 25 | [identity-preserved-contract-grain-farmer](identity-preserved-contract-grain-farmer/README.md) | Four Critical settlement defects FIXED (IP/malting/elevator premiums); identity gates unenforced, NEW Critical `manage_sprayer clean` snapshot crash, lever gated on `VAL-LOT-`. |
| 26 | [custom-hire-operator-farmer](custom-hire-operator-farmer/README.md) | F1/F15/F16/F3a FIXED; no sell-side seam, invisible contractor market, stateless capacity, no fuel/wear, unprofitable. |

## Severity legend

- **Critical** — crashes or mis-settles a run, or lets a caller mint money.
- **High** — blocks or misleads a competent agent trying to run a profitable season.
- **Medium** — dead/undocumented surface or survivable drift between intent and code.
- **Design** — intentional mechanic that still requires specific agent handling.

## Per-scenario documents

Each scenario folder contains a `README.md` index, one document per stage from the prompt's section 3, and a `findings-and-fixes.md` with severity-ranked findings, current status of every v1 finding, exact file/symbol-level fixes, and any new findings discovered in v2.

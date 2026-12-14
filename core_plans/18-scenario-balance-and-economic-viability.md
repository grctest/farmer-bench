# Core plan 18 - Scenario balance, economic viability and cross-persona debt

> **Bundle:** digests C37a, C37b, C38a, C38b, C39a, C39b, C40a, C40b, C41a, C41b, C42 - 116 persona scenarios.
> **Evidence:** 575 findings - C10 H72 M235 L258. Source-verified; runtime never re-probed.
> **Read with:** every other plan. This is the cross-persona map: most scenario findings are instances of a shared engine defect already planned elsewhere; the remainder are balance/calibration and multi-year-horizon questions.
> **CORE_BACKLOG modules in scope:** all - these personas span the whole engine.

## 1. Why this bundle

The scenario prompts are whole-strategy lenses. They rediscover the same defects
from many directions (zoned path, caller-trusted inputs, day-of-year math,
provider schemas, cash from fields, NAV authorities), which is useful as
**corroboration**: a defect that appears in 30 independent personas is not an
audit quirk. But they also expose two things no single-entity audit can:

1. **Economic viability is not established for almost any persona.** The project's
   own reference year is unprofitable, several enterprises are structurally
   loss-making at the published anchors, and multi-year mechanics cannot complete
   inside a 365-day run.
2. **The horizon-vs-strategy mismatch** - winter crops, organic transition,
   perennials, strip trials and long rotations cannot pay back in one year, yet
   planting/enrolling is allowed.

This plan therefore focuses on balance, horizon policy, enterprise margin views and
the reference baseline, and defers the shared engine defects to the plan that owns
each authority (see the routing table in §5).

## 2. Evidence base

| Digest | Audits | Severity | Richest |
|---|---|---|---|
| C37a | 11 | H4 M28 L30 | acreage spot check, biosecurity, breeding genetics |
| C37b | 12 | C1 H7 M21 L25 | conservation lease (Critical), maintenance shop, crops-only, cow |
| C38a | 11 | H6 M28 L27 | farm security, feedlot, ecosystem stacking |
| C38b | 12 | C2 H8 M22 L21 | hands-off delegator (Critical), fuel logistics, high-input flower |
| C39a | 11 | C1 H6 M13 L27 | honey, input bulk buyer, intercrop grazing |
| C39b | 12 | C3 H6 M30 L20 | maintenance shop (Critical), lender collateral, minimum-input flower |
| C40a | 11 | H7 M15 L16 | nitrogen MRTN, precision agronomy |
| C40b | 12 | C1 H7 M29 L26 | preventive herd health, rotation planner, price forecast |
| C41a | 11 | C1 H13 M22 L24 | seed production (Critical), spray ticket, seedbed |
| C41b | 12 | H7 M19 L35 | verification-ready (15), tile drainage, welfare |
| C42 | 1 | H1 M8 L7 | worker safety/PPE (16) |

## 3. Shared root causes

1. **No fixed-seed paired evidence for any persona strategy** - the committed reference year is unprofitable and its acceptance band was lowered.
2. **Multiplier-only mechanics on a capped baseline** - opt-in upgrades (layer program, combine settings, certification) are dominated by defaults.
3. **Multi-year mechanics vs 365-day horizon** - bearing ages, transition years, 3-season trials.
4. **Caller-declared values trusted as measured state** - recurring across ~30 personas.
5. **Enterprise-level margin/attribution views missing** - apiary, protected cultivation, shared capacity.
6. **Provisional anchors treated as final** - swine, milk, flower, energy.
7. **Same engine defect rediscovered by many personas** - strongest evidence for the other plans.

## 4. Work packages

### WP-SC01 A reference year that is profitable or an honest band (P0)
- **Problem:** The project's own reference path ends near 0.35x opening NAV for crops-only, and the response was to lower the acceptance band floor to 0.3 rather than reconcile the economics. No fixed-seed crops-only margin separates crop operations from opening fixed obligations. The band must not be lowered again to pass.
- **Evidence:** `crops-only-farmer#F-CRO-02`, `runner/lifecycle-drivers.ts` band floor (315-325), band check (697-714).
- **Files:** `runner/lifecycle-drivers.ts`, `docs/reference/scripted-year-baseline.json`, `runner/scenario-library.ts`.
- **Change:** Separate opening fixed obligations from crop-enterprise P&L in the driver, rebalance (prices, costs, yields, obligations), and add a fixed-seed reconciliation regression before accepting the band.
- **Acceptance:** a 365-day crops-only run reconciles cash + receivables + inventory + NAV and ends at or above the floor; the band is not lowered again; a paired input/no-input arm differs only by the modelled lever.

### WP-SC02 One paired fixed-seed lens per persona (P1)
- **Problem:** Persona lenses patch lot value, machine condition, soil NPK, traceability, yield, power availability or stand yield instead of running the mechanic, and several personas have no lens; the committed baseline is unprofitable so no claim is testable. Without this every persona's economic verdict stays "not established".
- **Evidence:** `cold-start-machinery#CS-01`, `ecosystem-credit-integrity#ECO-10`, `drought-pasture-failure-livestock#LIVE-07`, `compound-disaster-campaign#F-08`, `hail-swath#HS-09`, `humidity-leaf-wetness#HL-01`, `mud-trafficability#MT-06`, `hive-siting#HS-02`, `multi-year-climate-regime#C-07`, `smoke-lightning-work-window#P18-M4`, `solar-radiation-generation#SR-03`, `potato-late-blight#PB-8`, `storm-outage-automation#SOA-01`, `thermal-index-early-warning#TIE-03`, `summer-heat-spike#SHS-03`, `wind-drift-downwind-exposure#WD-11`, `greenhouse-specialty-crop-farmer#GRH-01`.
- **Files:** `runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`, `#COUNTERFACTUAL_LENSES`, `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`, `docs/reference/scripted-year-baseline.json`.
- **Change:** Mark every proxy spec `proxy: true`, then add paired two-arm drivers that establish the same farm, vary only the persona lever, run 365 days, and assert signed NAV/cash/grade deltas with both terminal hashes. Add a protected-cultivation enterprise margin/observation/lever where none exists.
- **Acceptance:** each lens fails when the underlying seam is disabled and reports a non-zero delta only when arms differ; existing proxy lane ids keep their values; the committed baseline includes at least one profitable paired run.
- **Coordination:** same work as plan 16 WP-EN12 - one owner, and every plan depends on the artifact.

### WP-SC03 Low-input / no-cooler / minimum-capital paths (P0)
- **Problem:** The minimum-input flower persona cannot complete a whole-field cut without a 400,000¢ cooler (`flowerCoolingGate` is a hard prerequisite with no no-cooler outcome), and the zoned path skips the gate entirely; holding mode is inferred from structure condition rather than persisted on the lot. There is no flower-specific no-input lever or grade rule, so a deliberate low-input plan is indistinguishable from neglect.
- **Evidence:** `minimum-input-flower-farmer#F93-01`, `#F93-02`, `#F93-04`, `#F93-05`.
- **Files:** `crop-completion.ts#applyFlowerHarvestCompletion`, `crop-zones.ts#harvestZone`, `storage.ts#holdFlowers`, `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `flower-quality.ts#advanceFlowerQuality`, `flower-enterprise.ts`, `phenology.ts#dailyQualityProduct`, `postharvest.ts#POSTHARVEST_LINES`, `registry/profit-levers.ts#profitLeversToolEntries`.
- **Change:** Add an `ok:'no_cooler'` gate variant plus a lean holding tier, stamp `holdingMode` on the lot in both harvest surfaces and `holdFlowers`, apply the 24 C/55% RH decay, and call the gate from `harvestZone`; add a bunch-based flower postharvest line and a published flower no-input advisory.
- **Acceptance:** a no-cooler harvest mints a `florist_c`-or-worse lot that decays at no-cooler rates and sells via `florist_direct`/`flower_cull`; a zoned flower harvest without a cooler queues `COOLING_REQUIRED` while a grain zone is unaffected; a flower line upgrades a bunch lot while a kg line refuses it.

### WP-SC04 Horizon policy for multi-year strategies (P0/P1)
- **Problem:** Winter wheat cannot mature in a 365-day run yet planting is allowed; a 3-year organic transition is unreachable; orchard bearing ages of 3-5 years exceed the horizon; a 1-year strip trial can never reach a variety decision (3 seasons needed); perennial blocks report "bears within horizon" off by one. Capital and fees are spent with no in-run return.
- **Evidence:** `sunlight-day-length#L-1`, `warm-winter-vernalization#V1`, `#V10`, `certified-organic-ecosystem-farmer#F09-01`, `apiary-orchard-pollination-grade-farmer#F106-01`, `perennial-orchard-vineyard-farmer#F17-01`, `#PB-03`, `precision-agronomy-farmer#F08-01`, `conception-to-weaning#CW-08` (horizon-independent but adjacent).
- **Files:** `catalog/data/crops/winter_wheat.json`, `engine/run-config.ts#requiredHarvestHorizonDays`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`, `engine/certifications.ts#certificationUnreachableThisRun`, `engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`, `engine/strip-trials.ts#stripTrialEstimate`, `runner/scenario-library.ts`, `state/opening-scenarios.ts`.
- **Change:** Add an in-season spring-plantable vernalizing cereal (or allow benchmark spring planting) or score winter crops over an explicit 730-day horizon; refuse or require acknowledgement for multi-year planting in 365-day runs; publish carryover-only profiles for unreachable transitions; give perennial personas an in-window path (opening bearing block, juvenile nursery sale, under-vine intercropping) without accelerating multi-year profiles; grade strip-trial confidence by estimate quality so a 1-year trial can decide.
- **Acceptance:** a vernalizing crop planted in-window reaches maturity in the run (or a 730-day run does); a 365-day winter-wheat planting is refused or acknowledged; a strawberry block harvests and sells in-year and an opening 4-year apple block harvests in year 0; a 1-year 6-replicate trial with a large true difference yields a non-null decision at day 300.
- **Coordination:** overlaps plan 04 WP-C03, plan 16 WP-EN39, plan 08 certification; one horizon-policy decision by the owner should apply everywhere.

### WP-SC05 Enterprise margin and attribution views (P1)
- **Problem:** The apiary has no enterprise budget/margin/observation or profit lever; protected cultivation has no margin or capital-repayment view at all (no `protectedEnterprise`/`greenhouseBudget` symbol exists); shared-asset costs post farm-wide with no enterprise allocation although work orders carry `enterpriseId`; flower has no NAV bucket; the cash projection models payables only, so receivables, contracts and stored grain are invisible inflows.
- **Evidence:** `honey-farmer#HNY-01`, `greenhouse-specialty-crop-farmer#GRH-01`, `three-enterprise-shared-capacity-farmer#TESC-01`, `mixed-flower-oilseed-farmer#F95-01`, `liquidity-manager-farmer#L34-R1`.
- **Files:** `bees.ts#createApiarySystem`, `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `registry-apiary-upkeep.ts`, `tools/registry/profit-levers.ts#get_profit_levers`, `engine/observe.ts#buildObservation`, `protected-cultivation.ts#buildProtectedStructure`, `greenhouse-climate.ts#advanceGreenhouseNight`, `scheduler/work-orders.ts#WorkOrderState.enterpriseId`, `engine/ledger.ts`, `state/nav.ts#detailedNavSync`, `tools/registry/finance.ts#project_cash_flow`, `financial-report.ts#buildCashFlowReport`, `scoring.ts`.
- **Change:** Add `apiaryEnterpriseBudget`/`apiaryEnterpriseObservation` and a `protectedEnterpriseBudget`/observation aggregating capital, energy, scout/service, seed, labour/utilities and sale premium by season, published through observation and a profit lever; thread `enterpriseId` into ledger posting metadata and expose per-enterprise economics; add a flower NAV bucket keyed by `isFlowerLot`; add scheduled inflows to the cash projection with the payables-only basis kept as a labelled sub-view.
- **Acceptance:** after one harvest/feed/treatment the apiary margin equals the ledger sums and a no-apiary run publishes no margin derived from caller prices; after one structure night, one batch and one sale the protected margin equals summed postings with payback remaining capital; one generator fuel debit splits across three allocation records summing to the posted cents; a bunch lot appears on its own NAV line; a 10-day 50k disbursement shows as a non-critical inflow.

### WP-SC06 Persona economic calibration (P1)
- **Problem:** Several enterprises are structurally unprofitable at the published anchors: swine live cull and carcass outlets pay at most 29,040¢ / 26,913¢ against a 30,000¢ purchase; milk is priced 2.27x its Class III calibration; the flower demand cap makes field-scale flowers negative; security controls cost 605,000¢ + 45,000¢ + 62,400¢/yr against 2,500¢ theft severity with deterrence caps; solar/energy capital cannot pay back in one season; layer registration is strictly dominated; forced molt is a pure cost.
- **Evidence:** `swine-pork-farmer#SW-04`, `cow-farmer#F-COW-01`, `cut-flowers#CF-01`, `ornamental-sunflower#OS-01`, `farm-security#FS-2`, `solar-radiation-generation#SR-07`, `chicken-farmer#F-CHK-01`, `#F-CHK-02`.
- **Files:** `catalog/data/animals/animals.json`, `catalog/data/products/livestock.json`, `engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`, `tools/registry/markets.ts`, `dairy-operations.ts#MILK_CLASS_III_BASE_CENTS_PER_CWT`, `calibrated-livestock.ts#CALIBRATED_DAIRY`, `flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES`, `#floristDemandCapBunches`, `farm-security.ts#SECURITY_CONTROLS`, `#theftNight`, `poultry.ts#startForcedMolt`, `#layerProductionFactor`.
- **Change:** Reconcile each provisional anchor with its purchase/feed/dressing basis and publish the intended profitable path; decide milk's authority (catalog all-milk vs Class III + components); scale flower demand or add buyers; recalibrate security loss/control costs or document them as guardrails; treat energy as a multi-year asset or state the one-season NAV honestly; add a molt reset so a managed flock beats an unmanaged one.
- **Acceptance:** each enterprise's intended outlet/grow path covers purchase plus feed at market weight; a reference-component milk lot settles at the calibrated base plus documented premiums and no caller input changes it; a 1-acre flower block clears most bunches at florist grades; a protected-year security loss plus control costs is strictly below unprotected losses (or the guardrail is documented); post-molt lay is at least pre-molt.

### WP-SC07 Caller-trusted inputs across personas (P1)
- **Problem:** The same shape recurs in ~30 personas: a handler persists or acts on a caller assertion instead of deriving it from engine state, bypassing a paid or verified path. Examples: honey storage revalues from caller climate/weeks; rent requested and decided by the tenant; `bufferM` disables the label buffer; `seasonPhase`/`noShowProb` price hiring; `clampCondition` grants free protection; `nitrogenTankLevelPct`; `daysLate` on filings; `outcome` on verify_task; embryo/AI sire inputs; warranty artifacts.
- **Evidence:** `honey-farmer#HNY-06`, `land-expansion-leasing-farmer#LAND-02`, `label-compliant-applicator-farmer#LA-1`, `seasonal-hiring-farmer#SH-01`, `#SH-02`, `root-crop-storage#F24-01`, `conception-to-weaning#CW-02`, `manure-nutrient-plan-farmer#MF-03`, `large-crew-multi-foreman-farmer#F-CRE-03`, `breeding-genetics#F-BG-04`, `hands-off-delegator#HD-02` (adjacent).
- **Files:** one authority per case - `bees-storage.ts#manageBeesStorage`, `lease-engine.ts#decideRentRenegotiationForState`, `work-order-planning.ts#sprayLegalContextWithBuffer`, `tools/registry/labor.ts` hiring, `crop-quality.ts#applyRootFrostExposure`, `registry-consent.ts` filing, `delegation.ts#verifyTask`, `advanced-reproduction.ts#scheduleSyncProtocol`, `registry-work-orders.ts#fallAnhydrousAllowed`.
- **Change:** Derive the value from persisted state, ignore and echo caller values in `ignoredArgs`, and refuse when state is absent. (Where a caller value is genuinely a decision input - e.g. a target rent - keep it but bound it by engine authority.)
- **Acceptance:** caller 0 cannot change a posted cost; a second same-day call cannot re-apply an effect; the readout names the derived value.

### WP-SC08 Duplicate-engine-defect routing (P1)
- **Problem:** Scenario findings duplicate work already planned under another plan; if each persona session "fixes" its own copy, the same engine bug is patched five ways. This WP is the routing authority.
- **Evidence:** `sell_spot` guards one lot but settles another (`crops-only-farmer#F-CRO-01` = plan 17 WP-S04), trafficability (`compaction-trafficability#F-CT-01` = plan 15 WP-Z12), provider schemas (`many` = plan 15/02/10), custom-crew year-less bookings (`harvest-logistics#H33-R1c` = plan 15), zone-vs-whole-field flower cooler (`flower-zone-specialist#F96-02` = plan 04 WP-C01), `recordHerdBirth` litres→newborns (`colostrum-neonatal#L-67-1` = `conception-to-weaning#CW-01` = plan 02 WP-L01).
- **Files:** this document plus the owning plan per row.
- **Change:** For every scenario finding, first locate the owning plan/WP (the routing table in §5). Only open a new WP when no plan owns the defect.
- **Acceptance:** no two plans contain a WP for the same underlying function; each shared finding id appears in exactly one owning plan with cross-references.

## 5. Routing table - persona finding families to owning plan

| Finding family (recurring) | Owner |
|---|---|
| Zoned path bypasses quality/settlement/planting inputs | Plan 04 WP-C01 (with 03 WP-E23, 01 WP-M19, 02 WP-L18) |
| `sell_spot` guard lot vs settlement lot; lien outlets | Plan 17 WP-S04 / 06 WP-F01 / 07 WP-S01 |
| Trafficability cached flag vs live predicate | Plan 15 WP-Z12 |
| Provider schema derived from description words | Plan 15 WP-Z02 / 02 WP-L12 / 10 WP-P06 / 09 WP-I08 |
| Caller-declared state over persisted truth | Plans 15, 02, 06, 16, 17 (each owns its module) |
| Weather resolver bypass | Plan 16 WP-EN01 |
| Cash written from a field instead of the ledger | Plans 07 WP-S16 / 14 WP-Q20 / 15 |
| Day-of-year vs absolute ordinal | Plan 16 WP-EN32 / 14 WP-Q18 |
| Frost hardiness authority | Plan 16 WP-EN03/04 |
| Drought severity authority | Plan 16 WP-EN05 |
| Bloom calendar/apiary authorities | Plan 16 WP-EN06 / 02 WP-L10 |
| Herd aggregate clock / calving | Plan 02 WP-L01 |
| Vaccine cold-chain ratchet | Plan 02/18 WP-SC06 (needs a restock action) |
| Milk price authority | Plan 02 WP-L08 / 18 WP-SC06 |
| Flower demand/cooler/cut labour | Plan 04 WP-C12 / 18 WP-SC03 |
| Conservation/land payment mint | Plan 17 WP-S06 |
| Shop/repair NAV mint | Plan 01 WP-M01 / 07 WP-S02 |
| Margin/NAV readout authorities | Plans 06, 11, 17, 09 |
| Multi-year horizon | Plan 18 WP-SC04 |
| Paired lens evidence | Plan 18 WP-SC02 / 16 WP-EN12 |
| Enterprise margin views | Plan 18 WP-SC05 |
| Worker safety/PPE schema & readouts | Plan 15 WP-Z02 / 14? -> see row below |
| Worker safety state (injury readout, oxygen probe, PPE lifecycle, strain hours, filing double-charge, PPE account, train_worker doc) | Plan 15 (schema), 02/05 (labour), 16 (heat), new small WP in §4 WP-SC09 |

### WP-SC09 Worker safety and PPE record authority (P1)
- **Problem:** `get_safety_status` reports only infrastructure incidents and filters out `WORKER_INJURY`, so the persona's core outcome is invisible; the injury notice points at `hire_worker`; the readout hardcodes `buy_ppe` regardless of hazard; bin-entry handlers and preview use different air temperatures and `bin_entry`'s description promises an incident the code deliberately does not file; the oxygen-probe seam has no writer; one respirator clears spray for a six-hand crew and PPE stock never depletes or expires; strain exposure is projected from configured shift rather than hours worked; two Night authorities price the unfiled filing obligation differently and filing can double-charge; PPE is posted to the capital equipment account; `train_worker`'s description contradicts its exam behaviour.
- **Evidence:** `worker-safety-ppe-farmer#WS-01`..`#WS-16`.
- **Files:** `registry/observe.ts` (1440-1496), `engine/labor-system.ts` (825-877), `engine/safety-system.ts#workerStrainExposure` (42-67), `engine/labour-compliance.ts#sprayPPEStocked` (213-220), `#buyPPE` (486-560), `#ppeHazardFactor` (184-204), `registry-work-order-activation.ts` (513-529), `registry/storage.ts` (1030-1099), `registry/operations.ts` (639-662), `registry/infrastructure.ts#get_bin_safety_status` (506-521), `engine/bin-entry.ts` (24-75, 195-271), `engine/observe-alerts.ts` (3903 / now 4499), `engine/labour-compliance.ts#advanceLabourComplianceNight` (302-461), `engine/finance/payroll-night.ts` (34-90), `registry/labor-training.ts` (30-114).
- **Change:** Surface worker injury/illness days, persisted `labourManagement.injuries` and `compClaimsCents` in `get_safety_status` and include `WORKER_INJURY`/`WORKER_COMP_CLAIM` in safety notices; map the injury notice to `rest_worker`; derive the enabling tool from the dominant hazard with a precedence-ordered list; use one air-temperature authority (`storageAirForDay` with run weather) in both handlers and the preview and pass the same `air` into `performBinEntry`; correct the `bin_entry` description or charge an incident if intended; add a metered oxygen probe action or delete the seam; require allocated PPE units ≥ bindable hands and add expiry/consumption; pass actual hours worked into strain exposure; keep one unfiled-filing charging authority that writes a `LabourObligationRecord` and cap the total; post PPE to an expense/consumables account; correct `train_worker`'s description or route certification.
- **Acceptance:** after a Night injury the status shows worker, kind and days remaining and the notice resolves `rest_worker`; a hot day with full PPE and no certs returns the certification/heat tool while empty PPE with low heat returns `buy_ppe`; the preview risk equals the recorded dust/fire index on both handlers; after a probe the oxygen source is `persisted_probe`; one respirator with three hands refuses spray with `requiredUnits: 4`; a 4 h day reports zero strain even with a 12 h shift; after a Night charge, filing costs the remainder and the year total equals the cap; a PPE purchase leaves `equipment` unchanged; `train_worker`'s description matches both pass and fail.

## 6. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Baseline & lenses | WP-SC01, WP-SC02 | Must land first; every economic claim depends on it |
B - Horizon policy | WP-SC04 | One owner decision; touches crops/certification/perennials
| C - Enterprise margins | WP-SC05 | Readouts/attribution only |
| D - Calibration | WP-SC06 | Catalog/anchors; needs owner sign-off |
| E - Input authority | WP-SC07 | Cross-persona audit of caller-trusted values |
| F - Dedupe & routing | WP-SC08 | Meta-work; run before parallel sessions |
| G - Worker safety/PPE | WP-SC09 | Self-contained subsystem |

## 7. Coordination and deferral notes

- **This plan is the coordination hub.** Its §5 routing table should be consulted by every other sub-session before opening a new WP.
- The scenario targets overlap nearly every module in `CORE_BACKLOG.json`; assume contention. Check `LEDGER.json` and `git status` before touching a file; if another session is editing it, **defer the WP to the back of your queue** (see `00-coordination-and-deferral-protocol.md`).
- Owner decisions: multi-year horizon; band floor (must not be lowered again); milk price authority; swine anchor; flower demand; security economics; energy one-season vs multi-year; PPE coverage per crew vs per hand; oxygen probe add vs delete; `train_worker` certification; rotation default.

## 8. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative persona audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path and update the shared progress note.

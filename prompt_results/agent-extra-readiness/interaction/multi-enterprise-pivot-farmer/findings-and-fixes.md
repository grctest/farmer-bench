# Findings and fixes — multi-enterprise pivot farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) and/or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was reproduced: the pivot settles real state, holds the tick-system set, and re-baselines without invalid state.

---

## F1 — High: the bee-establish tool is hidden from the text tool list until after a colony exists

**File/symbol:** `src/farmbench/providers/prompt.ts#visibleToolNames:165-177` (line 176 slices to `MAX_PROMPT_TOOL_NAMES = 200`, line 144) and `#EXPANSION_TOOL_NAMES:147-163` (no bee tool). Root cause: `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:469-470` returns `0` for the `bees` lever while `state.apiary.length === 0`, so `visibleToolNames` cannot promote `manage_bees` through the opportunity path before the pivot.

**Live-caller chain:** `src/farmbench/providers/session.ts#runProviderDay` → `src/farmbench/providers/prompt.ts#buildDayPrompt:190` → `#visibleToolNames:166` → `availableTools(session)` and `visibleProfitOpportunities(state)` (line 171) → `.slice(0, 200)` (line 176). Tool registry index of `manage_bees` is 245.

**`--seed 1` probe:** `bun /tmp/opencode/probe-interaction-08/prompt-probe.ts` — `buildDayPrompt(session, 0)` before the pivot: `toolNamesInText.manage_bees = false`, and `opportunityTools` has no `manage_bees`. After `invokeTool(session,'manage_bees',{action:'establish'})`: `manage_bees = true` and `manage_bees` is first in `opportunityTools`. `bun .../tool-order-probe.ts`: `manage_bees` index 245, `buy_livestock` 232, `record_farm_plan` 300, plan reads 301–302, `buy_land` 92, `buy_machine` 135.

**Impact:** a text-only provider relying on the `Available tools:` line cannot discover the only tool that starts the bee enterprise; the lever that would advertise it is suppressed precisely when no colony exists. Native tool schemas still carry all 410 tools, so this is a text-channel reachability defect, not a registry defect.

**Fix:** add `manage_bees` to `EXPANSION_TOOL_NAMES` in `prompt.ts:147-163`, and give `opportunityRelevance`'s `bees` case a small non-zero pre-activation score (e.g. `apiaryActive ? 35 : 1`) so `visibleProfitOpportunities` advertises the establishing tool. Add a test asserting the seed-1 pre-pivot prompt contains `manage_bees`.

---

## F2 — High: `buy_land` mutates land state but no land domain or capability is registered

**File/symbol:** `src/farmbench/engine/active-domains.ts#activeDomains:11-35` (no land branch) and `#domainCapabilityMap:49-107` (no land entry), versus the live mutator `src/farmbench/tools/registry/leases.ts#buy_land:181-244` (posts `land`/`cash` ledger lines at 226–242 and appends a parcel + field).

**Live-caller chain:** `invokeTool(session,'buy_land',...)` → `registry/leases.ts#buy_land:187` → `parcelClosingCostsCents` (`engine/parcel-transfers.ts`) → `state.land.parcels` + `state.fields` mutation. Derived truth readers that omit land: `dispatcher.ts:1075` (`activeDomains`) and `observe.ts#buildObservation:1223` (`domains`), both calling `active-domains.ts#activeDomains`.

**`--seed 1` probe:** `bun .../probe.ts` — `buy_land` with `crp_ready_strip_35` returned `ok:true`, `fieldId:"F-002"`, `fields 1→2`, `parcels 1→2`, but `domainGrowth.gained = ['apiary','bees']` only and `domainGrowth.postPivot.hasLandDomain = false`. `bun .../land-probe.ts` independently confirmed `domainsAfter` unchanged after a successful land purchase.

**Impact:** the prompt's core guarantee that a pivot into "livestock, bees, machinery and land grows active domains" is false for land; any domain-gated capability or observation that should key off acquired land cannot do so.

**Fix:** add a `land` branch to `#activeDomains` (e.g. `if (state.land.parcels.some(p => p.tenure === 'owned') || state.fields.length > 0) domains.push('land')`) and a matching entry in `#domainCapabilityMap` with `present` from the same predicate; add a regression test that `buy_land` grows `activeDomains` and that `assertDomainCapabilities` still passes.

---

## F3 — High: re-baselining works but is unverifiable for a text-only caller

**File/symbol:** `src/farmbench/providers/prompt.ts:140` (`record_farm_plan: ['plannedRevenueCents','plannedExpenseCents']` — omits `amend`, `capitalIntentCents`, `acreageByEnterprise`) and `#visibleToolNames:165-177` / `#MAX_PROMPT_TOOL_NAMES:144` (plan reads at registry indices 301–302 are cut).

**Live-caller chain:** `providers/session.ts#runProviderDay` → `prompt.ts#buildDayPrompt:190` → `#visibleToolNames:166` (slice at 176). Filing path itself is live: `tools/registry/farm-plan.ts:39` → `engine/farm-plan.ts#recordFarmPlan:112-118,129-156`; verification path: `tools/registry/farm-plan.ts:71-97,110-117` → `#latestFarmPlan:204-224` and `#farmPlanVariance:172-201`.

**`--seed 1` probe:** `bun .../probe.ts` — duplicate without `amend` → `PRECONDITION_FAILED`; with `amend:true` → `FARMPLAN-0-2`, `revision:1`, `supersedes:'FARMPLAN-0-1'`, `get_farm_plan_status.current.id = FARMPLAN-0-2`, variance resolves to the amended plan. `bun .../prompt-probe.ts` — `get_farm_plan_status` and `get_farm_plan_variance` absent from the text prompt both before and after the pivot, while `record_farm_plan` is present (promoted by a lever) but its cheat-sheet shows only two arguments.

**Impact:** the code re-baselines correctly, but a text-channel agent is not told the `amend` flag exists and cannot see the tools that would confirm the supersession link, so it cannot reliably complete stage 7 through the advertised surface.

**Fix:** (1) extend `prompt.ts:140` to `['plannedRevenueCents','plannedExpenseCents','capitalIntentCents','acreageByEnterprise','amend','note']`; (2) add `get_farm_plan_status` and `get_farm_plan_variance` to `EXPANSION_TOOL_NAMES` (`prompt.ts:147-163`); (3) include a one-line protocol note that re-filing requires `amend:true`.

---

## F4 — Medium: three of the four pivot purchases add no domain because the opening farm already has those domains

**File/symbol:** `src/farmbench/engine/active-domains.ts#activeDomains:12-24` (presence-only branches for livestock, machinery, storage) and `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState` (seed-1 opening has `livestock.length=1`, `machinery.machines.length=10`, `structures.length=6`).

**Live-caller chain:** `engine/facade.ts#createRun` → `#buildStartingState` → `opening-scenarios.ts#buildOpeningState` → `assertDomainCapabilities` (facade.ts:155). Growth readers: `dispatcher.ts:1075` and `observe.ts:1223`.

**`--seed 1` probe:** `bun .../probe.ts` — opening `domains=[farm, livestock, machinery, storage]`; after buying 4 head, establishing bees, buying a machine and buying land, `domains=[farm, livestock, apiary, bees, machinery, storage]` and `gained=['apiary','bees']`. Herds went 1→2 and machines 10→11 with no domain change.

**Impact:** the benchmark headline "pivot grows active domains" is only satisfied by the bee branch at seed 1; counting-domain assertions cannot distinguish a one-herd farm from a diversified multi-enterprise farm.

**Fix:** either document that `activeDomains` tracks domain *kinds* not counts (and that the canonical opening pre-activates livestock/machinery/storage), or add finer-grained domains (per-species herd, machine class, owned-land) that change with purchases; at minimum publish per-domain counts in `buildObservation` so growth is observable even when the domain name is unchanged.

---

## F5 — Medium: observation exposes domains but not the capability map or the current farm plan

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1208-1244` — `domains: activeDomains(state)` at line 1223, but no `capabilities` or `farmPlan` field. `domainCapabilityMap` appears only in the alert loop at `observe.ts:1987-1995`; `farmPlanAlerts` is consumed only by `tools/registry/farm-plan.ts:116`.

**Live-caller chain:** `providers/session.ts#runProviderDay` → `observe.ts#cachedObservation` → `#buildObservation`; dispatcher `get_observation` → `dispatcher.ts` observation builder → same function.

**`--seed 1` probe:** `bun .../probe.ts` — `observationToolOk:true`, 32 observation keys, `observationHasCapabilityMap:false`, `observationHasFarmPlan:false`; direct `buildObservation(state()).domains` matched the tool's domains.

**Impact:** stage 1 of the loop cannot be satisfied from one read. An agent must know to call two extra tools whose names are hidden from the text prompt (F3), so it may pivot without knowing a plan exists or which capabilities are live.

**Fix:** add `capabilities: domainCapabilityMap(state)` and a compact `farmPlan: { currentPlanId, filedDay, revision, supersedes, filed: boolean }` to the object returned at `observe.ts:1208`, reusing `latestFarmPlan(state)` from `engine/farm-plan.ts#latestFarmPlan:204`. Keep `farmPlanAlerts` in the status tool per `lat.md/runner-scripts.md#Whole-farm planning and budgeting`.

---

## F6 — Medium: capability `present` means "array exists", making the domain-misconfiguration alert unreachable

**File/symbol:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap:52-78` — `present: Array.isArray(state.livestock)` / `Array.isArray(state.apiary)` / `Array.isArray(state.machinery?.machines)` / `Array.isArray(state.structures)`, while the adjacent `note` says e.g. `no apiary state (legacy)`. Consumer: `observe.ts:1987-1995` skips a capability unless `enabled && !present`.

**Live-caller chain:** `#domainCapabilityMap:49` ← `#assertDomainCapabilities:110-118` ← `engine/facade.ts:155,211,271`; and ← `observe.ts:1987` ← `buildObservation` ← dispatcher `get_observation`.

**`--seed 1` probe:** `bun .../probe.ts` — at opening (apiary empty) `caps` contains `{domain:'apiary', enabled:false, present:true}` with the note "no apiary state (legacy)"; after establishing, `{enabled:true, present:true}`. No `domain:*` alert was emitted at any checkpoint; `assertDomainCapabilities` returned `ok`.

**Impact:** the `present` flag is misleading as an observation signal and the high-severity misconfiguration alert cannot fire for the four array-backed domains; `enabled` and `present` are derived from the same non-empty check, so `enabled && !present` is unsatisfiable for them.

**Fix:** redefine `present` as "non-empty configured state" (e.g. `state.apiary.length > 0`) for livestock/apiary/machinery/storage, align each `note` with that predicate, and re-run the probe to confirm the alert fires only for a genuinely enabled-but-unconfigured seam (e.g. `manure` with a filed flag but missing plan).

---

## F7 — Medium: the whole-farm plan's credit effect is split between a state-derived tool and a caller-trusted tool

**File/symbol:** `src/farmbench/tools/registry/finance-credit.ts#request_credit:152-158` derives `farmPlanFiled` from `state.extendedSystems.farmPlan.plans.length`, and `src/farmbench/engine/credit.ts#creditDecision:208` gates `government_direct` on it. By contrast `src/farmbench/tools/registry/finance.ts#get_credit_status:945-963` passes `farmPlanFiled: input['farmPlanFiled'] === true` straight from caller arguments.

**Live-caller chain:** `invokeTool('request_credit')` → `finance-credit.ts:209-223` → `creditDecision` → `engine/credit.ts:196-219`; parallel path `invokeTool('get_credit_status')` → `finance.ts:950-957` → the same `creditDecision` with caller-supplied prerequisites.

**`--seed 1` probe:** `bun .../credit-probe.ts` — after filing `cash_flow_projection`, denying a commercial product, and before a farm plan: `request_credit` → `CREDIT_DENIED / reason:"FILING_REQUIRED"`. After `record_farm_plan`: `request_credit` → approved (`loanId:"CREDIT-government_direct-CRD-0-1-1"`, `rateBps:538`). On the same state, `get_credit_status(..., farmPlanFiled:false)` → denied with `COMMERCIAL_DENIAL_REQUIRED`.

**Impact:** the plan genuinely reaches an economic decision (a positive finding), but two public tools report opposite decisions from identical state. An agent may conclude filing had no effect, or may spoof prerequisites in the status read.

**Fix:** make `get_credit_status` derive `farmPlanFiled`, `commercialDenialOnRecord` and `cashFlowProjectionFiled` from state using the helpers already imported by `finance-credit.ts#request_credit:134-152,170`, and report any caller override as `ignoredArgs` instead of honoring it.

---

## F8 — Low: observed opportunity slice is eight, documented as four

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45` (`= 8`) applied at line 1216; `lat.md/tools.md#Observations:24` says "up to four".

**Live-caller chain:** `buildObservation:1215-1222` ← `cachedObservation` ← dispatcher `get_observation` and `providers/prompt.ts#buildDayPrompt:216`.

**`--seed 1` probe:** `bun .../opportunities-probe.ts` — `observationSlice` length 8 before and after the pivot; ids reordered from `[poultry, crop, …]` to `[bees, poultry, crop, …]`.

**Impact:** documentation drift; the agent actually sees more levers than documented (and rotation works), but a reader of `lat.md/tools.md` undercounts the surface.

**Fix:** update `lat.md/tools.md#Observations` to say eight (preferred, since rotation is live), or set `MAX_OBSERVED_OPPORTUNITIES = 4` if the four-item contract is intentional. Documentation change deliberately not made by this audit.

---

## F9 — Low: seed-1 land catalog leaves most parcels unaffordable, so pivot order matters and is undocumented

**File/symbol:** `src/farmbench/tools/registry/leases.ts#buy_land:210-225` (cash-only `INSUFFICIENT_FUNDS` check) over the catalog loaded by `src/farmbench/catalog/land-auctions.ts#loadLandAuctionCatalog`; prices documented in `lat.md/land-water.md#Parcels and ownership:7-11`.

**Live-caller chain:** `invokeTool('buy_land')` → `leases.ts#buy_land:187` → catalog parcel lookup → `INSUFFICIENT_FUNDS` branch at 216–225.

**`--seed 1` probe:** `bun .../land-probe.ts` — cash at open 10,000,000c; only `crp_ready_strip_35` (6,300,000c + 126,000c closing) affordable; `river_bottom_80` (41,600,000c), `hill_quarter_160`, `irrigated_120` and `dads_place_240` unaffordable. The first main-probe run, which selected the first for-sale parcel, returned `INSUFFICIENT_FUNDS` with `requiredCents:42432000` at day 180.

**Impact:** an agent that tries the natural large parcel first loses tool rounds; no observation or tool description hints which parcels are affordable.

**Fix:** add an `affordable` / `totalCents` field to a land-status observation (or to the `buy_land` rejection `data`) so the agent can select a parcel without trial and error; optionally add a financed purchase path via `engine/credit.ts`.

---

## F10 — Low: design docs contradict the implemented re-baselining contract

**File/symbol:** `lat.md/agent-readiness.md#Adaptive strategy-switching farmer:83` ("recordFarmPlan forbids re-filing a plan for the year, so variance cannot re-baseline after a pivot") versus `src/farmbench/engine/farm-plan.ts#recordFarmPlan:112-143` (supports `amend:true`, `revision`, `supersedes`) and `lat.md/agent-readiness.md#Post-v2 remediation pass:25` ("farm-plan amendments with re-baselined variance" closed). `lat.md/runner-scripts.md#Whole-farm planning and budgeting:55-59` also omits `amend`.

**Live-caller chain:** `tools/registry/farm-plan.ts:39` → `#recordFarmPlan:94-157`; verification via `#latestFarmPlan:204-224` and `#farmPlanVariance:172-201`.

**`--seed 1` probe:** `bun .../probe.ts` produced `FARMPLAN-0-2` with `revision:1`, `supersedes:'FARMPLAN-0-1'`, `get_farm_plan_status.current.id='FARMPLAN-0-2'`.

**Impact:** a new agent reading the design docs will conclude the pivot cannot be re-baselined and may skip stage 7 entirely, even though the implementation is correct.

**Fix:** correct `lat.md/agent-readiness.md:83` and document `FarmPlanInput.amend`, `revision` and `supersedes` in `lat.md/runner-scripts.md#Whole-farm planning and budgeting`. Documentation change deliberately not made by this audit (docs-only run constraint).

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `manage_bees` absent from text tool list until a colony exists; bee pivot not discoverable when needed |
| F2 | High | `buy_land` mutates land/field state but `activeDomains`/`domainCapabilityMap` have no land entry |
| F3 | High | Re-baseline works via `amend:true`, but plan query tools are past the 200-name text cut and `amend` is omitted from the cheat-sheet |
| F4 | Medium | Opening state pre-activates livestock/machinery/storage; only bees grow domains across the four purchases |
| F5 | Medium | Observation publishes `domains` but not capability map or current farm plan |
| F6 | Medium | Capability `present` is `Array.isArray(...)`, so the domain-misconfiguration alert is unreachable and notes are misleading |
| F7 | Medium | `get_credit_status` trusts caller `farmPlanFiled` while `request_credit` derives it — opposite decisions on the same state |
| F8 | Low | Opportunity slice is 8 in code, 4 in docs |
| F9 | Low | 4 of 5 seed-1 parcels unaffordable; no affordability hint before `INSUFFICIENT_FUNDS` |
| F10 | Low | `lat.md/agent-readiness.md:83` claims re-baselining is impossible; implementation supports it |

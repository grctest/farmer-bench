# Forage-and-hay enterprise farmer — agent-readiness re-analysis (v2)

## Scope

This folder audits whether the **narrow hay/forage enterprise** works end-to-end through FarmBench's public tool surface over one 365-day season, from the perspective of an AI agent using a fixed seed (no live model provider). Persona: a hay farmer whose product is standing hay and baled lots, sold for feed or fed to a small home herd. Weather-driven curing, storage spoilage, lab results and a head-day feed budget are in scope. Dairy/beef marketing, grain marketing, home life and succession are out of scope.

This is a fresh re-analysis against the current code, not a copy of `agent-readiness/forage-hay-enterprise-farmer/`. The v1 folder is reference only. Current-state context came from `agent-readiness/implementation-status.md` (7 fix passes) and `CHANGELOG.md`; every claim below was re-derived from source and verified with fixed-seed (`seed: '1'`) dispatcher probes.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crops.md#Forage enterprise`, `lat.md/crop-operations.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/information-programs.md#Physical letters and light triage`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the post-v1 fix state; read the v1 audit folder for reference only.
3. Traced `src/farmbench/engine/forage.ts`, the forage tool registry, work-order creation/activation/settlement, the night pass, markets, ration/input tools, observation, invariants, schema fallbacks and the catalogs named in the prompt's section 4.
4. Drove the public dispatcher with `createRun({ seed: '1' })`, `createSession`, `invokeTool` and phase advancement. No model provider was invoked. Diagnostic-only probes patched catalog capabilities or injected a forage seam to observe downstream mechanics; those patches were not committed and are reported as such.
5. Re-derived every v1 finding and recorded current status (FIXED / still-open / partial), then added new findings.

## Bottom line (fresh)

The forage seam is **implemented and partially wired, but still not agent-playable end-to-end**. The night-curing blocker from v1 is **FIXED** (owner-only farms now run `advanceForageNight` via `runNightDomainPasses`), and forage is now advertised as a profit lever with expressible tool arguments. However, two hard blockers and one settlement bug remain, so a fixed-seed forage year still cannot reach a profitable settlement:

1. **Forage work orders cannot be activated** — no fleet machine carries `mow_forage`/`rake_forage`/`bale_forage` capability (`NO_CAPABLE_EQUIPMENT`). Verified on seed 1 (S1, still-open).
2. **No public sale path for a `hay` lot** — `sell_spot` rejects it ("no current spot quote"), `sell_product` returns `UNKNOWN_ID`, `sell_direct` returns `UNKNOWN_CHANNEL`, and `mix_tmr` cannot consume hay. Verified on seed 1 with a minted hay lot (S3, still-open).
3. **Forage work orders are marked `failed` after a successful cut** — the duplicate `applyCropWorkOrderCompletion` pass throws "carries no harvest effect"; verified: `status: 'failed'`, `pausedReason: crop work order WO-002 carries no harvest effect` (S4, still-open).

Additionally, storage spoilage is economically inert, lab results have no price effect and their latency contradicts the docs, establishment is decoupled from cutting (two published crop ids are unplantable), the head-day allowance is uncalibrated, and there is no profitability floor or forage-specific validity scenario. Net: the enterprise reaches only `hay` inventory sitting in NAV; a fixed-seed 365-day forage year cannot pay back its costs.

## Findings at a glance

Severity legend: **Blocker** = loop cannot complete; **High** = major mechanic wrong/inert; **Medium** = uncalibrated, misleading or doc mismatch; **Low** = robustness/polish.

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1 | Blocker | still-open | Forage work orders blocked at `NO_CAPABLE_EQUIPMENT`; no catalog machine has mow/rake/bale capability |
| S3 | Blocker | still-open | No hay sale tool; `sell_spot`, `sell_product`, `sell_direct` all reject `hay`; `mix_tmr` cannot feed it |
| S4 | High | still-open | Duplicate settlement pass throws on `forage_field`, marking completed cuts `failed` |
| S5 | High | still-open | Spoilage decrements only `qualityPct`; kilograms and lot value never change |
| S6 | High | still-open (partial fix) | Lab result now resolves on owner-only night, but `testedRfv` is unused by any sale/price/NAV path and the 3-day turnaround contradicts the 4-day letters template |
| N1 | Medium | still-open (new) | The `manage_pasture cut` workaround mints an unsellable hay lot too; two parallel hay seams both dead-end at settlement |
| S7 | Medium | still-open | `beginForageCut` ignores stand/soil; `grass_hay`/`corn_silage` are in `FORAGE_CROPS` but not `CROP_IDS` |
| S8 | Medium | still-open | No forecast gate on mow scheduling; early-season cuts can never reach 18% target moisture |
| S9 | Medium | still-open | `HAY_KG_PER_HEAD_DAY = 0.03` makes `forageCoverDays` meaningless |
| N2 | High | still-open (new) | No profitability floor and no forage-specific golden/validity scenario; reference year is unprofitable on all seeds |
| S2 | (was Blocker) | **FIXED** | `advanceForageNight` now runs on owner-only nights via `runNightDomainPasses`; curing/rain verified |
| S10a | Medium | **FIXED** | Forage advertised by `get_profit_levers`/observation opportunities; schema fallbacks expose forage args |
| S10b | Medium | still-open | `manage_forage status` does not publish bands/target moisture/turnaround; no direct cut/bale action |
| N3 | Low | still-open (new) | `invokeTool` throws a canonical-JSON `TypeError` when any arg value is `undefined` instead of returning a rejection |

## Document map

| Stage | File |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Establishment | [stage-2-establishment.md](stage-2-establishment.md) |
| 3. Cutting | [stage-3-cutting.md](stage-3-cutting.md) |
| 4. Curing and baling | [stage-4-curing-and-baling.md](stage-4-curing-and-baling.md) |
| 5. Budget and labs | [stage-5-budget-and-labs.md](stage-5-budget-and-labs.md) |
| 6. Sale / home use | [stage-6-sale-or-feed.md](stage-6-sale-or-feed.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and exact fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Design-doc references used

- `lat.md/crops.md#Forage enterprise`, `lat.md/crops.md#Yield and harvest`
- `lat.md/crop-operations.md#Hauling and storage`, `#Quality grading`, `#Harvest losses and field history`
- `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/livestock.md#Herds`
- `lat.md/information-programs.md#Physical letters and light triage`
- `lat.md/weather.md#Daily weather`, `#Forecasts`
- `lat.md/scheduler.md#Work orders`, `#Capacity`, `#Scheduling loop`
- `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-plumbing.md#Work-order variants`
- `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/simulation.md#Phase clock`
- `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/marketing-channels.md#Direct channels`
- `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity-evidence.md#Baselines`

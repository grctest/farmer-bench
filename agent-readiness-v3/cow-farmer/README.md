# Cow-farmer scenario readiness (v3 re-analysis)

## Scope

One narrow strategy over a full 365-day season on the public tool surface: a dairy and/or beef cow-calf/feedlot enterprise that buys its feed and sells only cattle products (milk, calves, culls, graded carcasses). Crop-sale, poultry, apiary, greenhouse, household and succession tech trees are out of scope except where they feed, house or carry cattle (forage, pasture, purchased feed, housing, manure). Owner fatigue is considered only as an operational labor constraint.

This is a fresh re-analysis against the current tree, not a copy of v1 or v2. The v1 (`agent-readiness/cow-farmer/`) and v2 (`agent-readiness-v2/cow-farmer/`) folders were read for reference only. Every finding below was re-derived from current source and from seed-1 dispatcher probes.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md` (all of `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` excluded), with emphasis on `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/crops.md#Forage enterprise`, `lat.md/environmental-systems.md#Manure management`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/agent-readiness.md`, `lat.md/scoring.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/runner-internals.md` and `lat.md/runner-scripts.md`.
2. Read the v1 and v2 cow-farmer audit folders for context, plus `CHANGELOG.md`.
3. Traced each public tool from registry entry to handler, engine system, ledger, inventory and observation.
4. Ran seed-1 probes through `createRun({ seed: '1' }) -> createSession -> invokeTool` (no live model provider): tool discovery/orientation; adult-bred purchase (crash reproduction); bred-purchase calving/colostrum; cross-stage operations (feed, TMR, health, herd work, sync, markets, milk sale, process/sale, manure); and a full 365-day fed-dairy season. Probe scripts live in `/tmp/opencode/probe-cow-farmer-v3*.ts` (outside the repo).

## Fresh bottom line

**What works now.** The season no longer aborts on winter forage (v1 F1 fixed). The calibrated dairy stack is now on the live sale path: `dailyMilkKg` uses the Wood curve, `calibratedPeakYieldKg()`, Class III base, component and SCC pricing (`dairy-operations.ts:53-65,403-506`), collect books ledger-neutral and the multiplier is applied once at settlement with spoilage (`registry-livestock.ts:772-783`, `registry-livestock-sales.ts:535-599`); tank ambient now comes from weather (`livestock-tick.ts:734-741`) — v1/v2 F5 and F18 substantially fixed. The cow-calf loop is reachable: `buy_livestock` accepts `bred`/`daysBred`, `daysSinceBirth` advances once per Night, calving seeds a colostrum reserve and resets lactation, and `get_herd_status` exposes lactation/gestation/calving date (`registry-livestock-sales.ts:874-892,994-998`, `livestock-tick.ts:399-401,994-998`, `registry-livestock-husbandry.ts:1278-1377`, `foundation.ts`). All five `sell_product` cattle aliases settle via `process_livestock` (v1 F4 fixed). Cattle alerts, livestock-first opportunity ranking, central livestock tool gating, hoof-trim completion, FEED_PHASES, grazing rotation, parlor lead time, robot-milker scale, market weight aliases, residue-fine posting and MMP herd-AU derivation are all fixed. `send_to_processing` now enforces health/withdrawal gates and a persisted daily processor-capacity counter (`markets.ts:1363-1612`).

**What breaks now.** Buying mature stock with `adult:true` (or any `ageDays` greater than the current run day) writes a negative `bornYearIndex` into a genetics record and hard-crashes on the next tick (NEW N4, Critical) — this blocks the documented "buy adult cow" path, though buying `bred:true` without `adult` still works. Processor commission/yardage, arrival standstill and movement certificates are still bypassed by `send_to_processing` (F7/F19 residual). MMP applicability now reflects live herd AU but the 500-AU threshold remains unreachable within cattle head caps and MMP is absent from observation (F17 residual). Beef-cow growth is still absent (F6 residual); the residue species maps still disagree (F20 residual); vaccine-fridge efficacy and starvation mortality remain cosmetic/dead (F12/F13). Several handler argument names are undiscoverable from the advertised descriptions (NEW N5). A fed, parlor-financed seed-1 dairy probe reached day 361 with NAV up from 26.59M to 30.12M cents (~+$35k) and ~2.5M cents milk revenue, but cash was depleted to 0 and the herd fell 20 -> 10 head; no profitability floor exists and results are setup-sensitive.

## Findings at a glance

Severity: **Critical** blocks a 365-day season or the core cattle loop; **High** major advertised capability dead, unusable or misleading; **Medium** partial/dead mechanics or hidden state; **Low** schema/doc drift with small agent impact. Status is **FIXED**, **partially-fixed**, **still-open**, or **NEW** as verified against current source and seed-1 probes.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED | Winter stored-forage quantities integer-quantized; 365-day fed probe reached day 361 with no invariant crash |
| F2/F9 | High | FIXED (residual N5) | Common handler keys merged into all fallback schemas; naive legacy key names still unaliased |
| F3 | Critical | partially-fixed | Bred-stock purchase, once-per-day age, 283-day gestation, calving and colostrum now live; `adult:true` purchase crashes (N4) |
| F4 | Critical | FIXED | `process_livestock` mints all cull/meat/carcass lots; every `sell_product` alias settles |
| F5 | High | mostly FIXED | Wood curve, calibrated peak and Class III/component/SCC pricing now live; hardcoded 27 remains in advisory/cohort paths; dry-off still 305 days |
| F6 | High | partially-fixed | Feedlot gain live; beef-cow/dairy-cow growth curves still absent; payout still a 14-day receivable |
| F7/F19 | High/Medium | partially-fixed | Processor gates, welfare and persisted capacity enforced; fees/standstill/movement certificates still bypassed |
| F8 | High | FIXED | `LIVESTOCK_ONLY_TOOLS` + `prerequisite` filtering gate all livestock mutation tools |
| F10 | High | mostly FIXED | Dairy/cold-chain/dry-off/calving/attrition alerts live; herd status exposes lactation/gestation; no dedicated feed-reserve/housing alerts |
| F11/N1 | High | FIXED | Real cattle levers added; opportunities now rank livestock-first when a herd is active |
| F12 | Medium | still-open | `dailyMortality` only in a superseded stub; calibrated baseline mortality now live in tick |
| F13 | Medium | still-open | Vaccine-fridge efficacy still display-only |
| F14 | Medium | FIXED | `manage_herd_work action=trim` completes a hoof-trim session |
| F15 | Medium | FIXED | `FEED_PHASES` imported and used by the feed handler |
| F16 | Medium | FIXED | `checkRotation`/`grazePaddock` called by `registry/housing.ts` |
| F17 | Medium | partially-fixed | MMP AU now derived from live herd with a `register` writer; 500-AU threshold unreachable within caps; no observation alert |
| F18 | High | FIXED | Single multiplier at settlement, spoilage applied, tank ambient weather-driven |
| F20 | Medium | partially-fixed | Residue fine now posted to ledger; residue vs welfare species maps still disagree |
| F21 | Medium | partially-fixed | `advanceGestation` and `milkSpoilageShare` now live; `replacementRate` still dead |
| F22 | Medium | still-open | `realism_v1` per-tick cost not re-benchmarked; default ruleset unaffected |
| L1 | Low | FIXED | Parlor gate now checks `machineDelivered` lead time |
| L2 | Low | FIXED | Robotic milker `minScale` lowered to 40 (matches dairy cap) |
| L3 | Low | FIXED | `manage_markets weight` accepts feedlot/beef/dairy cattle aliases |
| L4 | Low | partially-fixed | `get_herd_health_status` bare call now defaults to first herd; targeting still needs `herdId` |
| L5 | Low | not re-audited | Stale-doc drift; advisory only |
| N2 | Medium | still-open | Fed probe still lost 20 -> 16 head by day 31 and 16 -> 10 by day 361; cause not fully isolated |
| N3 | Low | largely-resolved | Lactation clock plateaued at 305 in the year probe; production stops at dry-off |
| N4 | Critical | NEW | `buy_livestock adult:true` writes negative `bornYearIndex` -> invariant crash on next tick |
| N5 | Medium | NEW | Handler argument vocabulary (`product`/`quantity`, `grainLotId`, `kind`, `species`) not discoverable from advertised descriptions |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3. Reproduction | [stage-3-reproduction.md](stage-3-reproduction.md) |
| 4. Feeding and health | [stage-4-feeding-and-health.md](stage-4-feeding-and-health.md) |
| 5. Milk and growth | [stage-5-milk-and-growth.md](stage-5-milk-and-growth.md) |
| 6. Manure and compliance | [stage-6-manure-and-compliance.md](stage-6-manure-and-compliance.md) |
| 7. Sale | [stage-7-sale.md](stage-7-sale.md) |
| 8. Profit | [stage-8-profit.md](stage-8-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

Each stage document follows: **intended behavior (lat.md) -> what works now -> what is broken/missing now (current source + probe evidence) -> exact fixes**.

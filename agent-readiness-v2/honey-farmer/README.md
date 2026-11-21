# Agent readiness review (v2) — the honey farmer (apiary only)

Fresh, code-verified re-audit of whether an AI agent running **only bees and apiary products** can complete a 365-day season through FarmBench's public tool surface and turn a profit. This supersedes the stale `agent-readiness/honey-farner/` (v1) review: every v1 finding was re-derived against current sources and re-probed with fixed seed `1`.

## Scope

- **In scope:** four-phase/365-day clock; the single `manage_bees` dispatcher and all its actions; colony establishment, placement, feed/water/treat/requeen/split/reposition; pollination offers/contracts/settlement; honey harvest, grade, extraction, storage, forage, buyer standing and sale; observation/alerts; apiary invariants; NAV/profit.
- **Out of scope:** crop sales, cattle, poultry, greenhouse, household/succession. A crop field matters only where a pollination contract or bloom bonus needs one. Extraction labour is a cost/capacity constraint only.
- **Not applicable here:** the open `collect` shared-`productUnits` pool (bees mint `honey_extracted` inventory lots directly in `registry-apiary-harvest.ts:234-243`, they do not go through `collect`); `hoof_trim` sessions; co-op failure capital calls; `water-rights.ts` irrigation order; `record_farm_plan` re-filing; `autoResumeDecision`; automation/sensor NAV buckets; `get_advice` ops-log wiring.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the current (post-7-pass) state; re-read the v1 honey-farner docs for reference only.
3. Verified every claim against current `src/` files listed in `prompts/06-honey-farmer.md` section 4 (and adjacent modules).
4. Drove the public dispatcher with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider). Probes covered orientation/read tools, exported tool schemas, establishment + placement, two rationed input orders on one day, the `requireStandPlan` gate, all care actions, harvest into a real lot, the advisory actions, graded sale settlement, and two full 365-day seasons (grade A vs processing).
5. Cited `lat.md/<file>#<Section>` and `src/<path>:<line>`; line numbers were checked against the current files.

## Bottom line (FRESH, seed 1)

The apiary loop is **mechanically complete end-to-end**: one `manage_bees` registration routes 14 actions, a fresh farm can establish and place colonies without a gate, care actions mutate state, pollination contracts settle to cash, harvest mints a real `honey_extracted` inventory lot, and `sell_product` posts cash. Several v1 blockers are now **FIXED**: the provider-facing schemas (`site`, `offerId`, `hiveCount`, `standPlanId`, `quantityKg`, `channel`, etc.), the duplicate-notice crash, the watering state-mutation crash, and grade premiums reaching cash (grade A sale = 50,000¢ vs processing = 20,000¢ for the same 100 lb lot).

What still breaks for an agent **NOW**: the stand-plan gate is still a dead end (`plan_move`/`stand_upkeep` do not satisfy it, error names no enabling tool); the published apiary calibration is still re-exported-but-unused dead code; observations still have no apiary slice/alerts and the 4-item opportunity cap pushes the `bees` lever out of `get_observation`; watering is still functionally inert (`waterL` is never read by the engine); `grade`/`extraction`/`storage`/`forage` are still read-only advisories; buyer standing is still self-reported; pollination cash still settles with no crop or bloom delivered; oversupply/carryover economics still never post to the ledger; and `get_apiary_quality`/`inspect` still hide colony strength, mites and feed ETA.

**Profit: still negative.** A no-contract 4-hive seed-1 season closed at NAV 22,082,809¢ from 27,486,000¢ (−5,403,191¢); with grade processing the sale loss widened the delta to −5,433,116¢. This matches the repo-wide fixed-cost/yield calibration gap (`agent-readiness/implementation-status.md:180-183`, `README.md:3-7`). No apiary-only strategy clears a profit floor today.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HF-1 | Critical | **FIXED** | Provider schema now exposes all `manage_bees` action arguments (COMMON_TOOL_ARG_KEYS merge); verified exported schema contains `site`, `offerId`, `hiveCount`, `standPlanId`, `quantityKg`, `quantityL`, `waterCheckPassed`, `distanceKm`, `nightMove`, `crewSize`. |
| HF-2 | Critical | still-open | `requireStandPlan` dead end: after `accept_contract`, `place` on the reserved colony fails; `plan_move` and `stand_upkeep` do not unblock; only an undocumented-in-error `standPlanId` works. |
| HF-3 | Critical | **FIXED** | `uniqueNoticeId` in `inputs.ts:268-271`; two rationed orders on one day produce `NOTICE-INPUT-ETA-0-1` and `-2`, `end_day` succeeds. |
| HF-4 | High | still-open | `CALIBRATED_APIARY`, `APIARY_BLOOM_CALENDAR`, winter-loss/surplus helpers are re-exported by `bees.ts:3-8` but never consumed; live values come from `apiary.json`. |
| HF-5 | High | still-open | No apiary slice and no `apiaryAlerts()` in `observe.ts`; no queen/mite/feed/withdrawal/honey/buyer alerts reach the agent. |
| HF-6 | High | still-open | Pollination contracts settle real cash at `endDay` with no field, crop stand, bloom or `pollinationFactor` effect. |
| HF-7 | High | PARTLY FIXED | Crash/invariant fixed (water now copies state, `bees-actions.ts:369-376`); still functionally inert — `waterL` is never read by any engine system. |
| HF-8 | High | still-open | `grade`/`extraction`/`storage`/`forage` handlers return data with unchanged ledger and inventory; only `harvest` and `standing` mutate. |
| HF-9 | Medium | PARTLY FIXED | Grade multiplier now reaches sale cash (`registry-livestock-sales.ts:182-202,464-471`; verified 50,000¢ vs 20,000¢); oversupply discount and carryover cost remain advisory (`resolveHoneyOversupply` only in `honeyStorageEconomics`). |
| HF-10 | Medium | still-open | `manage_bees standing` still writes caller-supplied `deliveredContracts`/`missedContracts`/`residueViolations`/`yearsTrading`; settlement never updates standing. |
| HF-11 | Medium | still-open | `get_apiary_quality` now filters by `colonyId` (FIXED sub-issue) but still omits health/population/honeyKg/mite/feed ETA; `manage_bees inspect` still ignores `colonyId`. |
| HF-12 | Low | **FIXED** | `channel` is present in the exported `sell_product` schema; the `auction` branch is reachable. |
| HF-13 | Low | still-open | `place` errors without the catalog factor (`bees-actions.ts:70-80`) while `reposition` defaults to `1.15` (`:1020`). |
| HF-14 | High | NEW | Observation hard-caps `visibleProfitOpportunities` to 4 (`observe.ts:29,841-842`); the `bees` lever is 14th in `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:95-99`) and never appears in `get_observation` even with colonies present. |
| HF-15 | High | still-open (carried) | No profitability floor: apiary-only seed-1 year ends ≈ −5.4M¢ NAV; fixed-cost/yield calibration needs external data (`implementation-status.md:180-183`). |

Severity legend: **Critical** = hard-stops a run or blocks the advertised tool surface; **High** = breaks a core apiary capability or misleads the agent about state; **Medium** = economics/visibility are advisory or self-reported; **Low** = minor drift or inconsistency. Status: **FIXED** = verified repaired since v1 with current source/probe evidence; **PARTLY FIXED** = one facet repaired, another still open; **still-open** = reproduced or confirmed in current code; **NEW** = not in v1.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts and opportunities, bloom/colony/buyer visibility |
| [stage-2-establishment.md](stage-2-establishment.md) | Establishment — `establish` vs `place`, `requireStandPlan`/`parseHiveBriefing`/`upsertApiarySeam`, siting and forage geography |
| [stage-3-colony-management.md](stage-3-colony-management.md) | Colony management — `inspect`/`feed`/`water`/`treat`/`requeen`/`split`/`reposition`, Varroa and winter losses |
| [stage-4-pollination.md](stage-4-pollination.md) | Pollination — `offers`/`accept_contract`/`inspect_contracts`, `pollinationFactor`/`effectiveHives`/`requiredHivesPerAcre`, settlement |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest — `harvest`, `grade`/`extraction`/`storage`/`forage`/`standing`, capacity and quality gates |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Sale and profit — honey lot → cash, buyer channels, oversupply/carryover, 365-day NAV result |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, per-v1 status and evidence, exact file/symbol fixes, new findings |

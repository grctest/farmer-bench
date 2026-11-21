# Agent readiness review (v3) — the honey farmer (apiary only)

A fresh, seed-1, code-verified audit of whether an AI agent can run **only bees and apiary products** through FarmBench's public tool surface over a 365-day season and turn a profit. This re-derives every finding from the current tree; the v1 (`agent-readiness/honey-farner/`) and v2 (`agent-readiness-v2/honey-farmer/`) folders were read for reference only.

## Scope

- **In scope:** the four-phase / 365-day clock; the single `manage_bees` registration and all routed actions; colony establishment and placement; `requireStandPlan` / `parseHiveBriefing` / `upsertApiarySeam` / `planHiveMove`; feed / water / treat / requeen / split / reposition; pollination offers and settlement; honey harvest, grade, extraction, storage, forage and buyer standing; observation alerts and profit levers; apiary invariants; NAV and cash.
- **Out of scope:** crop sales, cattle, poultry, greenhouse, household/succession. A crop field matters only where a pollination contract or a bloom nectar bonus needs one. Worker / extraction labour is considered only as cost and capacity.
- **Not applicable to this scenario:** `collect`'s per-species product pool (honey lots are minted directly in `registry-apiary-harvest.ts:257-267`), `hoof_trim`, co-op capital calls, water-rights irrigation ordering, `record_farm_plan` re-filing, `autoResumeDecision`, and automation/sensor NAV buckets.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Paid special attention to `lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/tool-domains.md#Bee and apiary actions`, `lat.md/tool-plumbing.md#Bees and apiary` / `#Apiary upkeep`, and the weather/markets/information/compliance docs named by the prompt.
2. Read the v1 and v2 honey-farmer audit folders for context, then re-verified each claim against current `src/` — no v1/v2 line number was trusted.
3. Adopted the persona and drove the **public dispatcher only** with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider). Probes covered: tool-registry uniqueness; orientation reads and observations; establish/place; the stand-plan gate and recovery; `offers`/`accept_contract`/`plan_move`/`inspect_contracts`; two rationed input orders in one morning; feed/water/treat/grade/extraction/storage/forage/standing; harvest at day 239 evening; graded sale settlement; pollination settlement with and without delivered crop; and two full 365-day apiary seasons.
4. Cited `lat.md/<file>#<Section>` for intent and `src/<path>:<line>` or `src/<path>#<symbol>` for the current implementation. All cited lines were read in this pass.

## Fresh bottom line (seed 1, current tree)

The apiary loop is **mechanically complete and far more agent-visible than at v2**: exactly one `manage_bees` registration routes all actions; `establish` is present; the stand-plan dead end is fixed and now names its enabling tool; observations carry an apiary slice, apiary alerts and the `bees` profit lever as the top opportunity; `get_apiary_quality` and `inspect` expose colony condition; harvest mints a graded, chain-audited inventory lot and books extraction labour; grade now reaches sale cash; and buyer standing is derived from settled contracts by default.

What **breaks now**:

- **CRITICAL (NEW HF-16):** a pollination contract that delivers no crop field settles at a 25% booking fee, but `assertApiaryContracts` requires `settlementCents === feePerHive × fulfilledColonies`; a 1-colony no-field contract **hard-crashes the run** at the day-240 settlement tick. For a strict apiary-only farmer this is the normal contract path.
- `apiaryWinterSurvivors`, `surplusHoneyRevenueCentsPerHive` and the calibrated pollination-fee band remain re-exported dead code; the calibrated bloom calendar only drives an alert and an `inBloom` flag, not nectar production (HF-4, still open).
- Bee `water` writes `waterL`, which no engine system ever reads (HF-7, still open).
- `grade` and `forage` are read-only advisories; `extraction` only mutates when `quantityKg` is supplied (HF-8, partly fixed).
- Oversupply `discountCents` is advisory; carryover `storageCostCents` now posts only when explicitly requested (HF-9, partly fixed).
- Honey grade is applied twice at sale (colony grade × lot grade), over-discounting a processing lot to a clamped 0.25 multiplier and desynchronising revenue from lot book value (NEW HF-17).
- `manage_bees standing` still accepts caller-supplied counters that overwrite derived standing (HF-10, partly fixed).
- **No profitability floor:** a 4-hive, no-contract seed-1 season harvested 90 lb of grade-A honey, sold for 45,000¢, and still closed at NAV 21,176,107¢ from an opening 26,586,000¢ — **−5,409,893¢**. This matches the repo-wide fixed-cost/yield calibration gap and needs external economic data (HF-15, still open).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HF-1 | Critical | FIXED | Provider fallback schema exposes all `manage_bees` arguments via `COMMON_TOOL_ARG_KEYS` merge. |
| HF-2 | Critical | FIXED | `requireStandPlan` now names `enablingTool`/`standPlanId`; `plan_move` upserts the plan id and unblocks `place` (probe-verified). |
| HF-3 | Critical | FIXED | `uniqueNoticeId` deduplicates same-day rationed-order notices (two orders probed, no crash). |
| HF-16 | Critical | NEW | No-delivery pollination settlement posts a 25% booking fee that fails `assertApiaryContracts`; run hard-crashes at day 240. |
| HF-4 | High | still-open (partly fixed) | Calibrated bloom calendar reached alerts/observation only; winter-loss curve, surplus-honey revenue and calibrated fee band remain unused. |
| HF-5 | High | FIXED | `Observation.apiary`, `apiaryAlerts()` and the `bees` opportunity now reach the agent. |
| HF-6 | High | still-open (partly fixed) | Settlement now checks a delivered crop field, but the no-delivery branch is HF-16's crash; full fee still needs an off-scope crop field. |
| HF-7 | High | still-open | `waterL` is written by `manage_bees water` but never read by the apiary engine. |
| HF-8 | High | partly fixed | `extraction` and `storage` now post ledger entries; `grade`/`forage` remain read-only, and `extraction` is advisory without `quantityKg`. |
| HF-14 | High | FIXED | `opportunityRelevance` ranks `bees` at 35 when an apiary exists; probe shows it first in `get_observation`. |
| HF-15 | High | still-open | No profitability floor / fixed-cost calibration; seed-1 apiary year ends ≈ −5.41M¢ NAV. |
| HF-9 | Medium | partly fixed | Grade now persists on lot and colony and reaches cash; oversupply discount still advisory. |
| HF-10 | Medium | partly fixed | Standing derived from settled contracts by default; caller overrides still fabricate it. |
| HF-11 | Medium | FIXED | `get_apiary_quality` and `inspect` now expose and filter colony condition fields. |
| HF-17 | Medium | NEW | Honey grade multiplier applied at both harvest and sale (clamped 0.25), over-discounting processing honey. |
| HF-12 | Low | FIXED | `channel` is in the exported `sell_product` schema; spot/auction branches reachable. |
| HF-13 | Low | FIXED | `place` and `reposition` share `apiaryPlacementFactor()` and the catalog factor. |
| HF-18 | Low | NEW | `get_bee_treatment_guard` ignores live apiary state and answers from a caller-supplied `supersOn`. |
| HF-19 | Low | NEW | `manage_bees` description omits water, reposition, grade, extraction, storage, forage, standing and `plan_move`. |

**Severity legend:** **Critical** = hard-stops a run or blocks the advertised tool surface. **High** = breaks a core apiary capability or misleads the agent about state. **Medium** = economics/visibility are advisory, self-reported, or mispriced. **Low** = minor drift, documentation, or consistency issue.
**Status legend:** **FIXED** = verified repaired since v1/v2 in current source and probe; **partly fixed** = one facet repaired, another still open; **still-open** = reproduced/confirmed now; **NEW** = not present in v1/v2.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — apiary quality, treatment guard, observation apiary slice/alerts, opportunities and bloom visibility |
| [stage-2-establishment.md](stage-2-establishment.md) | Establishment — `establish` vs `place`, stand-plan gate, hive briefings, siting and forage geography |
| [stage-3-colony-management.md](stage-3-colony-management.md) | Colony management — inspect/feed/water/treat/requeen/split/reposition, Varroa and winter losses |
| [stage-4-pollination.md](stage-4-pollination.md) | Pollination — offers/contracts, `pollinationFactor`/`effectiveHives`, settlement and the HF-16 crash |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest — `harvest`, grade/extraction/storage/forage/standing, capacity and quality gates |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Sale and profit — honey lot to cash, buyer channels, oversupply/carryover, 365-day NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol fixes, and NEW findings |

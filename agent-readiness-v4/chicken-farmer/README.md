# Chicken farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent running **only** a layer and/or broiler enterprise can complete a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; the v1, v2 and v3 folders were consulted and their proposed fixes were re-verified against source, not copied.

## Scope

- In scope: four-phase / 365-day clock, public tool registry and dispatcher, buying chicks/layers/broilers and feed, housing capacity, `manage_poultry`, daily care, health and withdrawal, egg accrual and lighting/molt, egg / spent-hen / meat-chicken sale paths, and NAV/cash.
- Out of scope: cows, bees, orchards, greenhouse, grain production except feed purchases, large-machinery tech trees, home life and succession. Owner fatigue counts only as an operational capacity constraint (`prompts/01-chicken-farmer.md` §5).

## Method

1. Read `prompts/01-chicken-farmer.md` in full, the v1/v2/v3 chicken-farmer folders, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (sections V2 re-analysis, Post-v2, V3 scenario sweep, V3 findings remediation, persona sections). Consulted all non-test `lat.md/*.md` docs for intent; used `lat check`/`lat locate` where direct lookup was cheaper than semantic search (no LLM key configured).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding and confirmed the current symbol/line. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`; every cited symbol was confirmed present in the current file.
3. Read the regenerated `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` to resolve the cross-persona profitability finding.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run in this pass (bun is available, but the full-season probes are comparatively expensive). Findings marked "source-verified, runtime not re-probed" rely on current source plus published artifacts; no probe result is fabricated.

## Fresh bottom line

The poultry seam remains **registered, schema-complete, reachable on owner-only farms, wired into the live tick, and correctly settled**. All v1 critical defects and all locally implementable v2/v3 fixes still hold: `COMMON_TOOL_ARG_KEYS` fallback schemas, owner-only Night hatchery passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`), per-head processor payouts, withdrawal gates, `uniqueNoticeId` (`src/farmbench/core/ids.ts:149`), catalog-priced processed lots, and live calibrated FCR.

One v3 finding is now **FIXED** (the stale doc clause — `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks) and one is **PARTIAL** (CF-15): `docs/reference/scripted-year-baseline.json` reports seed 1 −478,835¢ `profitable:false`, seed 2 +945,707¢ and seed 3 +1,469,650¢ (2/3 profitable, seed 1 unprofitable), and `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` now only defines the flag threshold, with published profitability flags verified bidirectionally against recomputed profit. No *layer-pure* profit figure was re-probed and no persona-specific band exists.

Three v3 findings remain genuinely **still-open** and are re-confirmed here: **CF-18 (High)** — registering a mature layer flock still seeds `batches: []` (`src/farmbench/engine/poultry.ts#registerPoultryCycle:98-113`) and `layerProductionFactor` returns zero with no laying batch (`poultry.ts:375-386`), so the documented "register your flock" step still imposes a 147-day hatch+rear blackout; **CF-19** — reserves mortality helpers remain superseded stubs (`src/farmbench/engine/livestock.ts#mortalityCheck:149`, flagged at `src/farmbench/engine/livestock-tick.ts:3`); **CF-20/CF-21** — the text argument cheat-sheet and three `lat.md` passages still drift. No NEW or REGRESSED defects were found.

Verdict: the narrow chicken strategy is **end-to-end operable and money-correct on seed 1**, but an agent that follows the registration guidance is still penalised by a production blackout; the reference is profitable only on seeds 2–3 (seed 1 −478,835¢) and persona-pure profitability remains unmeasured.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1 | Critical | FIXED | Fallback schemas merge real handler keys for `manage_poultry`/`buy_livestock`/`sell_product`. |
| CF-2 | Critical | FIXED | Owner-only Night passes run hatchery/layer seams. |
| CF-3 | Critical | FIXED | `send_to_processing` pays per head × head count. |
| CF-4 | Critical | FIXED | Withdrawal enforced on processing and `process_livestock`. |
| CF-5..CF-8 | High | FIXED | Collect allowlist, processed lots, genetics cap, unique notice ids. |
| CF-9..CF-14 | High/Medium | FIXED | Lay accrual, rearing gating, capacity, levers/alerts, calibrated FCR, prompt guidance. |
| CF-15 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable); no layer-pure band. |
| CF-16/CF-17 | Low | FIXED | Processor slots; shell quality reaches sale. |
| CF-18 | High | still-open | Registering a mature layer flock still zeroes eggs until a 147-day cycle completes. |
| CF-19 | Low | still-open | `dailyMortality`/`mortalityCheck` remain superseded stubs. |
| CF-20 | Low | still-open | `CORE_TOOL_ARGUMENTS` still omits poultry/sale argument keys. |
| CF-21 | Low | still-open | `lat.md` still describes the old accrual mechanics (`lat.md/livestock.md:41`). |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — herd status, care due, profit levers, observation alerts |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition — `buy_livestock`, feed/bedding, housing capacity |
| [stage-3-setup.md](stage-3-setup.md) | Setup — `manage_poultry` actions and Night hatchery |
| [stage-4-daily-care.md](stage-4-daily-care.md) | Daily care — feed/water/collect, chores, predation, welfare |
| [stage-5-health-and-breeding.md](stage-5-health-and-breeding.md) | Health/breeding — treatment, withdrawal, herd work, shop |
| [stage-6-production.md](stage-6-production.md) | Production — lay timing, photoperiod/molt, shell, egg units |
| [stage-7-harvest-and-sale.md](stage-7-harvest-and-sale.md) | Sale — `sell_product` aliases, processing, grade settlement |
| [stage-8-profit.md](stage-8-profit.md) | Profit — fixed-seed NAV/cash and the verified profitability flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes or mis-settles a run, or lets a caller mint money.
- **High** — blocks a correct/profitable poultry year or corrupts a core production mechanic.
- **Medium** — survivable drift or calibration gap.
- **Low** — contract/documentation drift with little practical impact.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

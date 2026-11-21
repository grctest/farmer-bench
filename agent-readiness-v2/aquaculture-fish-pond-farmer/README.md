# Aquaculture / fish-pond farmer — agent-readiness audit (v2 re-analysis)

## Scope

This folder audits one narrow FarmBench strategy under the current codebase: an AI agent runs **only** a bounded fish-pond enterprise — build → stock → grow → harvest → sell — across a single 365-day season, with no crops, herds, bees, or processing lines. It asks whether that self-contained loop is genuinely **exposed**, **reachable**, and **functional** through the public tool surface, and whether it can turn a profit. Scope guardrails from the prompt apply: farmer home life, succession, and livestock/crop/processing depth are out of scope except where a pond prerequisite depends on them.

This is a genuine re-analysis (v2). The v1 audit in `agent-readiness/aquaculture-fish-pond-farmer/` was read for reference only; every finding below was re-derived from current source and current fixed-seed probes.

## Method

1. Design intent was taken from the non-test `lat.md/*.md` docs and root `README.md` (not `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`), with special attention to `lat.md/livestock-systems.md#Routine procedures`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/finance.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/events-markets.md`, `lat.md/state-model.md#Active domains`, `lat.md/tools.md`, and `lat.md/scoring.md`.
2. Current state was learned from `agent-readiness/implementation-status.md` and `CHANGELOG.md`.
3. Implementation was verified directly in `src/farmbench/**`, re-checking every line citation.
4. Runtime evidence came from fixed-seed (`seed: '1'`) probes driven entirely through `createRun` → `createSession` → `invokeTool` (the dispatcher used by provider runs) and scored with `scoreFarmRun`. No model provider was invoked. Three probes were run: discovery/build/stock/gates, a two-cycle repeat plus 365-day score, and a clean single-cycle 365-day score plus duplicate-lot-id check.

## Bottom line (fresh — current code)

**The pond loop is mechanically callable end to end, but it is not agent-ready, and it is still a dead end. Critically, NONE of the v1 findings were fixed by the seven remediation passes documented in `implementation-status.md` — the aquaculture enterprise is byte-for-byte unchanged from v1.** Every v1 finding is **still open**, verified against current source and probes:

- All four engine operations exist, are registered as non-placeholder tools with correct schemas, post real ledger entries, and mutate real state. They are visible on day 1 with no availability predicate.
- The agent **still cannot discover the enterprise** through the advertised surfaces (`get_enterprise_status`, `get_profit_levers`, observation), and `build_fish_pond` **still does not return the pond id** needed for the next steps.
- The published economics are **still structurally loss-making**: 300¢ cost per fingerling vs 1.5 lb × 180¢/lb = 270¢ revenue — a **−30¢ gross margin per fingerling** — and a new pond is still booked into NAV at only 50% of capital.
- There is **still no growth/viability system, no labor/work-order, no fish health/water/feed tools, and no water/power/season/quantity gates**. The 120-day window is a pure elapsed-day subtraction.
- A fixed-seed (`seed: '1'`) single-cycle 365-day pond run loses **5,619,136¢ (~$56.2k)** on a 27,486,000¢ opening NAV; the no-op control on the same seed loses 5,406,308¢ — the pond-specific delta is about **−212,828¢**, so the pond cannot carry the farm's fixed overhead.

The cross-cutting brief's general "most findings FIXED across 7 passes" context does **not** hold for this narrow persona: `implementation-status.md` lists no aquaculture item, and a source-wide search shows fish code appears only in the engine module, the tool wrapper, and one invariant check.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | still-open | Negative unit economics: 300¢ cost vs 270¢ revenue per fingerling (`src/farmbench/engine/animal-enterprises.ts:18-23`). |
| F2 | Critical | still-open | Enterprise undiscoverable in all three discovery surfaces; build result omits `pondId` (`diversification.ts:171-182`, `crop-animal-expansion.ts:349`). |
| F3 | High | still-open | Pond capital booked at 50%, an immediate NAV penalty (`animal-enterprises.ts:194`, `scoring.ts:115-116,252`). |
| F4 | High | still-open | No nightly growth/viability system, no labor/work-order, no fish health/water/feed tools, no quantity/season gates. |
| F5 | Medium | still-open | No land/field requirement; pond cap only in a late global invariant; no enabling-tool hints. |
| F6 | Medium | still-open | Duplicate fish-lot ids on repeat same-year harvests (`animal-enterprises.ts:292`). |
| F7 | Medium | still-open | Prices are engine constants, not catalog/provisional/source-registered data. |
| F8 | High | still-open | No profitable pond-only reference; fixed overhead dominates the score. |
| N1 | High | still-open (NEW) | Seven remediation passes and the green 2,791-test suite never touched aquaculture; the one fish test covers only the happy path. |
| N2 | Medium | still-open (NEW) | No `aquaculture` domain in `active-domains.ts` (`hasDomain`/`activeDomains`/`domainCapabilityMap`) and no fish read/status tool. |

Severity legend: **Critical** = persona cannot be profitable or entered through advertised surfaces; **High** = major mechanic or integrity gap that blocks a clean end-to-end agent season; **Medium** = correctness/hygiene/discoverability gap that degrades but does not fully block the loop; **Low** = minor polish. Status is either **still-open** (verified broken in current code) or **FIXED** (verified resolved since v1).

## Document map

| Document | Stage / scope |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Can the agent discover fish ponds and the relevant tools? |
| [stage-2-build.md](stage-2-build.md) | Pond build, capital posting, NAV, prerequisites. |
| [stage-3-stocking.md](stage-3-stocking.md) | Fingerling purchase, caps, gates, discoverability. |
| [stage-4-growth-window.md](stage-4-growth-window.md) | 120-day growth window, nightly progression, viability. |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest trigger, yield, labor, repeat cycles. |
| [stage-6-sale.md](stage-6-sale.md) | `sellFish` / `sell_fish`, price source, cash settlement. |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day result and dead-end analysis. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 status decisions, and NEW findings with exact file/symbol fixes. |

## Headline probe results (`seed: '1'`)

| Checkpoint | Result |
|---|---|
| Opening (day 1, morning) | cash 10,000,000¢; NAV 27,486,000¢ |
| `get_enterprise_status` keys | `['diversified','offerings']` — no aquaculture |
| `get_profit_levers` / observation `opportunities` | no pond lever; `notices: []` |
| `build_fish_pond {acres:1}` | `OK`, data `{"acres":1}`; NAV → 27,286,000¢ (−200,000¢); pond id `POND-0-1` only in raw state |
| `stock_fish_pond {pondId:'POND-0-1', fingerlings:100}` | `OK`; cash −30,000¢ |
| Day 125 harvest | lot `FISH-POND-0-1-0`, 150 lb, value 27,000¢ |
| `sell_fish {quantityLb:150}` | `OK`; cash +27,000¢ |
| Two unsold same-year harvests | two lots, both id `FISH-POND-0-1-0` (no harness fault) |
| Single-cycle score, day 365 | NAV 21,866,864¢; **profit −5,619,136¢**; `profitable: false`; 0 harness errors |
| No-op control, same seed | profit −5,406,308¢ |

Runtime note: the single-cycle 365-day score was taken at absolute day 365 (clock `yearIndex:0, day:365`) after advancing only via public `end_phase` calls with `wake_in_days` and `end_day` for reflection windows. `harnessErrors` was empty throughout, so the loop is mechanically stable — it is the economics, discovery, and missing mechanics that block agent readiness.

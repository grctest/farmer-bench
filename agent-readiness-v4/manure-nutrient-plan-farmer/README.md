# Manure and nutrient-plan farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an agent can run a compliant manure/nutrient-management-season — filings and fees, storage, application, haul/compost, deadlines, profit — through the public tool surface. v4 re-derives every v3 finding against current source.

## Scope

- In scope: animal-unit threshold and MMP fees, storage registration/fill/overflow, application with setbacks and winter bans, haul/compost, deadline sweeps, fixed-seed profit (`prompts/52-manure-nutrient-plan-farmer.md` §3).
- Out of scope: herd production depth, certification premiums, biogas, home life and succession (§5).

## Method

1. Read `prompts/52-manure-nutrient-plan-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; shipped v3 regressions were read as corroborating evidence. All citations below were checked against current files.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source- and regression-test-verified, runtime not re-probed").

## Fresh bottom line

**One v3 finding is fixed; the headline blocker remains open.** F2 (High) is FIXED: adult livestock purchases no longer write an invalid birth year — `purchaseBirthDate`/`normalizeGeneticsBirthDate` (`engine/livestock-cohorts.ts`) are used by `buy_livestock`, verified by `tests/unit/engine/v3-livestock-fixes.test.ts:53-91` and `tests/unit/tools/v3-crossfile-livestock.test.ts:38-58`. Haul lot ids are also deduplicated via `uniqueNoticeId` (`engine/manure-storage.ts:385-390`).

**Still open:** F1 (Critical) — the MMP threshold is still 500 AU (`engine/manure-management.ts:11,102`) and the standard opening still uses `facility_swine_finisher_small` (`:56-66`), with no tool writing `extendedSystems.compliance.manureFacilities`, so the whole compliance/fee/deadline path remains unreachable in play. F3–F10 persist: free storage registration (`manure-storage.ts:212`), provider schema gaps, static setback inputs, unconfigured cadence enforcement, flat export pricing, opt-in winter split, thin observation, and two parallel manure accumulators. F11 remains verified working; published profitability flags are now verified bidirectionally (2/3 profitable, seed 1 unprofitable) but this does not unlock the MMP branch. No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | still-open (design/data) | MMP 500 AU threshold unreachable from the standard opening. |
| F2 | High | FIXED | Large adult-herd purchase no longer crashes the next Night tick. |
| F3 | Medium | still-open | Storage registration still charges `costCents: 0`. |
| F4 | Medium | still-open (partial) | Description lists required args; provider schema still lacks them. |
| F5 | Medium | still-open | Setback distances still read static field state. |
| F6 | Medium | still-open | Cadence enforcement still `'unconfigured'`. |
| F7 | Medium | still-open | Export price still flat 1.2 c/kg. |
| F8 | Low | still-open | Split winter rule still opt-in. |
| F9 | Low | still-open | Observation still omits MMP obligations and tools. |
| F10 | Low | still-open | Two parallel manure accumulators remain. |
| F11 | Info | verified working | Storage/overflow/compost/application mechanics settle real state. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | AU threshold, plan standing, fill, fee dues |
| [stage-2-plan-and-fees.md](stage-2-plan-and-fees.md) | Threshold, fees, cadence, retention |
| [stage-3-storage.md](stage-3-storage.md) | Registration, fill, overflow, compost |
| [stage-4-application.md](stage-4-application.md) | Nutrients, setbacks, incorporation, winter bans |
| [stage-5-haul-and-compost.md](stage-5-haul-and-compost.md) | Export pricing, freight, finished compost |
| [stage-6-deadlines.md](stage-6-deadlines.md) | Deadline sweeps, penalties, construction reviews |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed compliance/fertility payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **Critical** — blocks the persona's core strategy or makes a subsystem unreachable.
- **High** — reproducible crash or major capability loss.
- **Medium** — misleads the agent, misprices a decision, or leaves a rule unenforced.
- **Low** — advisory, drift, or marginal economics.
- **Info** — verified-correct behaviour.
- Status: **FIXED** verified closed; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.

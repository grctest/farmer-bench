# Conservation-lease farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 78 (`prompts/78-conservation-lease-farmer.md`): can an AI agent run a land-income landlord strategy — enroll hunting leases and conservation easements, collect annual payments, honour notices, accept clawbacks — end-to-end over a 365-day season through the public tool surface?

## Scope

- In scope: orientation (`get_land_enterprise_status`), enrollment, the `enterpriseUse` cropping stop, stewardship/safety notices and duties, termination/clawback, opportunity cost, and fixed-seed profit (prompt §3); the named §4 symbols (`land-enterprises.ts`, `field-state.ts#enterpriseUse`, `agronomy.ts#createAgronomySystem`, `scoring.ts#scoreFarmRun`, `observe.ts#buildObservation`).
- Out of scope: land purchase/sale, production on remaining acres, energy conversion, marketing, household life and succession except where an enrollment changes them.

## Method

1. Read `prompts/78-conservation-lease-farmer.md` in full; read `agent-readiness-v3/conservation-lease-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder; the related lease audits were consulted only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 sweep, V3 findings remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 finding and confirmed each symbol/line against the current tree. The post-v3 "lease/conservation fixes" in `CHANGELOG.md`/`lat.md/agent-readiness.md#V3 findings remediation` were re-verified, not copied.
3. Light fixed-seed (`createRun({seed:'1'})` → `createSession` → `invokeTool`) probe via `./node_modules/.bin/bun` confirmed tool registration and the `get_land_enterprise_status` payload. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.

## Fresh bottom line

The land-enterprise tree is **substantially more wired than at v3**. Confirmed **FIXED since v3**: CL-02 (a work-order choke now refuses planting on enrolled acres), CL-03 (a full duty lifecycle — acknowledge, night-breach detection, clawback, escalation alerts — now exists), CL-05 (one-year terms no longer over-extend and are swept at Night). **PARTIAL**: CL-01 has an engine helper `publishedLandEnterpriseBands()` but no tool exposes it (probe confirmed status returns only `enrollments`/`alerts`); CL-04 now has 8 opportunity slots and a dedicated observation alert but the `land_enterprise` lever still gains relevance only *after* an enrollment exists.

Genuinely **still-open**: CL-06 (no land-enterprise NAV bucket; the reference year is now 2/3 profitable with an enforced floor but seed 1 still loses ~$4.8k), CL-07 (single-field opening prevents holding both enterprises), and CL-08 (doc drift). No REGRESSED defects. Verdict: the loop now enrolls, stops cropping, tracks duties and claws back correctly; the remaining gaps are economics/observability, not broken mechanics.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CL-01 | High | PARTIAL (FIXED helper, still-open wiring) | `publishedLandEnterpriseBands()` added but not surfaced by any tool; bands/clawback still engine-only. |
| CL-02 | High | FIXED | Plant/harvest work orders now refuse `enterpriseUse` fields; no frozen-stand input waste. |
| CL-03 | High | FIXED | Duty records, `honour_land_enterprise_duty`, nightly breach clawback and escalation alerts now live. |
| CL-04 | Medium | PARTIAL | 8-slot opportunity slice + dedicated alert; lever relevance still requires an existing enrollment. |
| CL-05 | Medium | FIXED | `expiresYearIndex = yearIndex`; expired terms swept at enrollment and Night. |
| CL-06 | Medium | still-open (context improved) | No land-enterprise NAV bucket; 2/3 seeds now profitable with floor, seed 1 still −478,835c. |
| CL-07 | Low | still-open | One-field seed-1 opening prevents holding both enterprise kinds. |
| CL-08 | Low | still-open | `lat.md/enterprise-economics.md:47` still calls easements/hunting leases out of scope. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Status read, bands, obligations, run config |
| [stage-2-enrollment.md](stage-2-enrollment.md) | Booking annual payments by enterprise and field |
| [stage-3-cropping-stop.md](stage-3-cropping-stop.md) | `enterpriseUse` seam respected by agronomy/work orders |
| [stage-4-notices.md](stage-4-notices.md) | Stewardship/safety notices, duties, breach clawback |
| [stage-5-termination.md](stage-5-termination.md) | Early exit and published clawback |
| [stage-6-opportunity-cost.md](stage-6-opportunity-cost.md) | Foregone crop value vs payment; lever visibility |
| [stage-7-profit.md](stage-7-profit.md) | NAV, profitability floor, seed-1 outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — the strategy's core edge is unusable or misleads the agent into wasting resources.
- **Medium** — partial functionality, hidden state, or a survivable dead end.
- **Low** — advisory limitation or documentation drift with no direct money/mutation impact.
- Status: **FIXED** verified closed; **PARTIAL** improvement with a stated residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.

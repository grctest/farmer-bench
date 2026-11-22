# Conservation-lease farmer - scenario readiness audit (v3)

Fresh re-analysis of whether a land-income landlord strategy works end-to-end through FarmBench's public tool surface over one 365-day season. This is scenario 78 (`prompts/78-conservation-lease-farmer.md`), written to `agent-readiness-v3/conservation-lease-farmer/`. All findings are derived from the current source tree and seed-1 dispatcher probes, not copied from earlier audits.

## Scope and method

- Persona: an agent that enrolls hunting leases and conservation easements for annual non-crop income, honours restrictions and notices, accepts clawbacks on early exit, and deliberately shrinks cropped acreage. It does not crop enrolled acres, run energy projects, or trade. Land purchase/sale, remaining-acre crop production, energy conversion, marketing, household life, and succession are out of scope except where an enrollment decision changes them.
- Docs read: all non-test `lat.md/*.md` plus root `README.md`, with focus on `lat.md/land-water.md#Reconsidered land enterprises`, `lat.md/crops.md#Crop development`, `lat.md/finance.md#Ledger`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Crop and animal expansion`.
- Probes: fixed seed `1`, `createRun` -> `createSession` -> `invokeTool` (no live provider). Source was mirrored to `/tmp/opencode/fbprobe` because the workspace mount intermittently returned EIO to Bun; line/symbol citations below refer to the real `src/` paths and were verified against that mirror.
- Reference folders: no v1/v2 audit exists for this scenario. The related `land-expansion-leasing-farmer` audits cover buying/renting land and contain no easement/hunting-lease findings (grep-verified), so they were not used as a source of findings.

## Fresh bottom line

Land enterprises are **live and mostly wired** after the post-v2 remediation passes: they did not exist as a shipped tech tree in v1/v2, and the current tree registers all three tools at the right phases, books a real balanced ledger posting and cash movement on enrollment and early termination, writes the field `enterpriseUse` seam that the agronomy tick respects, and surfaces an active-obligation alert plus the issuing notice in the observation. Schema fallbacks express every argument (`fieldId`, `kind`, `acres`, `enrollmentId`), and invalid arguments reject cleanly.

What still breaks the narrower strategy:

- Published payment bands and restrictions are **not exposed on any tool**. `LAND_ENTERPRISES` is engine-only; the agent cannot compute the $65/ac vs $25/ac opportunity cost without reading source.
- Enrolled acres can **still be planted**. The work-order layer checks `energyUse` but never `enterpriseUse`, so a plant order binds resources and then the agronomy tick freezes the stand - a wasted-input dead end.
- Stewardship/safety notices are **notice-only**. Nothing tracks "honouring" a duty and nothing detects a breach; the only clawback is a voluntary early exit.
- The land-enterprise opportunity is **invisible in the 4-item observation opportunity slice** (index 26, relevance 0); only `get_profit_levers` reveals it.
- A "one-year" enrollment **over-extends** into year 1 and is never auto-swept; no recurring annual payment is booked.
- There is **no NAV bucket** for enrolled acres or obligations. On seed 1 the easement adds exactly one $2,600 cash credit to a ~$54k baseline loss; the strategy remains ~$51.5k in the red. Profitability still needs external economic data or a product decision.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| CL-01 | HIGH | NEW | Payment bands and restrictions are not published on the public tool surface; opportunity cost is not computable by an agent. |
| CL-02 | HIGH | NEW | `enterpriseUse` is not enforced at the work-order layer; enrolled acres can be planted into a frozen, never-harvested stand. |
| CL-03 | HIGH | NEW | Stewardship/safety notices are notice-only; no duty tracking, no breach detection, no obligation-break clawback. |
| CL-04 | MEDIUM | NEW | Land-enterprise lever never enters the observation's 4-item opportunity slice. |
| CL-05 | MEDIUM | NEW | One-year enrollment over-extends across year boundaries and is never auto-swept; no recurring payment. |
| CL-06 | MEDIUM | still-open (cross-persona) | No NAV bucket for land-enterprise acres/obligations and no profitability floor; seed-1 year still loses ~$51.5k. |
| CL-07 | LOW | NEW | Standard seed-1 opening has one field, so the "both enterprises" persona is not expressible without buying land. |
| CL-08 | LOW | NEW | Doc drift: `lat.md/enterprise-economics.md` still says hunting leases/easements are out of scope. |

No FIND status applies: there were no v1/v2 findings for this scenario to carry forward.

## Document map

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Enrollment](stage-2-enrollment.md)
- [Stage 3 - Cropping stop](stage-3-cropping-stop.md)
- [Stage 4 - Notices](stage-4-notices.md)
- [Stage 5 - Termination](stage-5-termination.md)
- [Stage 6 - Opportunity cost](stage-6-opportunity-cost.md)
- [Stage 7 - Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **HIGH** - the strategy's core edge is not usable or actively misleads the agent into wasting resources.
- **MEDIUM** - partial functionality, hidden state, or a dead end that degrades but does not block the loop.
- **LOW** - advisory limitation or documentation drift with no direct money/mutation impact.

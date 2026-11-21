# Prompt: The conservation-lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a land-income landlord** whose edge is annual non-crop revenue — enrolling hunting leases and conservation easements, collecting yearly payments, honouring safety and stewardship notices, and accepting clawbacks when obligations break. The purpose is to find out whether this narrower land-enterprise tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Reconsidered land enterprises (hunting leases, easements, restrictions, clawbacks).
- `lat.md/crops.md` — Crop development (`field.enterpriseUse` stopping crop development on enrolled acres).
- `lat.md/finance.md` — Ledger postings for enterprise payments, NAV treatment.
- `lat.md/scoring.md` — NAV and outcomes (enterprise acres in valuation).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — land-enterprise tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a conservation-leased operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this payment-collecting farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent enrols the acres where annual payments beat cropping, honours every restriction and notice, and terminates cleanly — or pays the clawback — when plans change. It does not crop the enrolled acres, run energy projects, or trade — land-enterprise income is the whole edge, and unlike the land-expansion farmer it shrinks the cropped footprint on purpose rather than growing it.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_land_enterprise_status`; does the agent see payment bands, restrictions, and active obligations?
2. **Enrollment** — booking annual payments by enterprise with published bands and restrictions.
3. **Cropping stop** — enrolled acres leaving crop development with the seam the agronomy tick respects.
4. **Notices** — stewardship and safety notices issued and honoured through the year.
5. **Termination** — freeing fields with published clawbacks on early exit.
6. **Opportunity cost** — foregone crop value versus enterprise payments on the same acres.
7. **Profit** — does a fixed-seed 365-day year reward well-chosen enrollments and punish broken obligations through clawbacks, or are enterprises cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block enrolled acres. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/land-enterprises.ts#` (`LAND_ENTERPRISES`, `enrollLandEnterprise`, `terminateLandEnterprise`, `landEnterpriseAlerts`).
- `src/farmbench/engine/state/field-state.ts#field.enterpriseUse` and `src/farmbench/engine/agronomy.ts#createAgronomySystem` skipping enrolled fields.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — enrolled acres and structures in NAV with forced-liquidation treatment.
- `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status` tools — are enterprise, field, and term arguments expressible and settled with ledger postings?
- `src/farmbench/engine/observe.ts#buildObservation` — do payment bands, restrictions, and active obligations surface with enabling tools before acres are double-committed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase or sale, crop production on remaining acres, energy conversion, or marketing except where an enrollment decision directly changes them. The lens is whether land enterprises are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/conservation-lease-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

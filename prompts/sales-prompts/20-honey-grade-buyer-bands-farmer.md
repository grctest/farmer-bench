# Prompt: The honey-grade-buyer-bands-farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: honey grade and buyer standing bands set price and capacity, with a computed-but-unused premium field**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — apiaries, honey harvest, honey grade and product sales.
- `lat.md/marketing-channels.md` — buyer channels, standing and capacity bands.
- `lat.md/community-welfare.md` — standing outcomes that gate buyer access.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a grade- and standing-priced honey sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages hive health to improve honey grade, checks buyer standing and capacity before committing a lot, and verifies that grade and standing change the cash received. It does not audit pollination contracts, environmental hazards or home life; grade-and-standing-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether honey value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` show honey grade, buyer standing, capacity bands and sale terms before a sale?
2. **Honey grade** — trace `honeyGrade`; does the grade mutate onto a sellable lot and change price?
3. **Standing and gate** — check `buyerStanding` and `buyerChannelGate`; does low standing actually block or shrink a channel?
4. **Premium field** — inspect `BuyerStanding.premiumPct`; is it ever read by a price calculation, or only computed and stored?
5. **Quality multiplier** — find live callers of `gradeMultiplier` on the persisted honey grade; does it reach the settlement price?
6. **Capacity** — confirm the buyer band limits the quantity the agent can sell, not just a displayed label.
7. **Public sale** — call the honey sale tool; confirm the engine-derived quote is used and caller prices rejected.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `BuyerStanding.premiumPct` is persisted and displayed, but the honey sale re-derives the premium from the band instead of reading the field, so the band and the paid premium can disagree. Specifically verify:

- `src/farmbench/engine/apiary-quality.ts#honeyGrade` — is the grade stored on the lot that is sold?
- `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` — is it a real gate on the dispatcher sale tool?
- `src/farmbench/engine/apiary-quality.ts#buyerStanding` — does it change price or capacity, or only status?
- `src/farmbench/engine/apiary-quality.ts#BuyerStanding.premiumPct` — find live readers; a field with no readers is a defect.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` `honeyGradeMultiplier` (reported as `gradeMultiplier(apiaryHoneyGrade)`) — does it feed a settled price, or is it a readout beside the standing multiplier?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit beekeeping disease, pollination timing or general crop marketing except where a honey sale directly changes them. The lens is whether honey grade and buyer bands are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/20-honey-grade-buyer-bands-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.

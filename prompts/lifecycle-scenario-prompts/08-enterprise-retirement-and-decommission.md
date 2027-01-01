# Prompt: The enterprise-retirement and decommission farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a farmer decides to stop an enterprise — a processing line, a diversified energy site or a livestock enterprise — and must retire the asset, discharge its decommission liability and clean up its seams**. The purpose is to find out whether the retirement/decommission path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Diversified enterprises` and `#Final energy settlement guards` — retirement, decommission liability and disposal proceeds.
- `lat.md/crop-operations.md#Value-added processing` — processing lines and finished-goods batches.
- `lat.md/machinery-labor.md#Automation and energy entities` — energy assets and automation retirement.
- `lat.md/land-water.md#Reconsidered land enterprises` — easements, hunting leases and land-enterprise termination.
- `lat.md/tools.md#Tool registry` and `lat.md/tool-catalog.md#Crop and animal expansion` — the tool surface that retires an enterprise.

From these documents first, understand which assets carry a decommission liability, what retirement requires, and what states must disappear with the asset.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer winding down a losing enterprise. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Build or acquire the enterprise, then retire it: check the liability, dispose of the asset, discharge the obligation and verify that no revenue tool or structure remains live. Try the insufficient-funds refusal path too.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real asset, liability and tool-availability effect, not a notice-only result):

1. **Orientation** — does `get_enterprise_status` show the live enterprise, its structure/asset id, outstanding decommission liability and the retirement tool?
2. **Eligibility** — does `retire_enterprise` validate the target, ownership and preconditions (including cash + disposal proceeds covering the discharge)?
3. **Discharge** — does retirement discharge the decommission liability exactly once, remove the site/structure/field seam and post disposal proceeds at the condition-adjusted resale value?
4. **Processing/postharvest lines** — do `decommission_processing_line` / `decommission_postharvest_line` release the line, retire its tools and refuse a live line's structure sale until decommissioned?
5. **Insufficient funds** — does a retirement that cash cannot cover refuse with `INSUFFICIENT_FUNDS` and leave the asset and liability intact?
6. **Once-only** — does a second retirement/discharge of the same asset do nothing and post no duplicate cash?
7. **Machinery/energy** — does `unlay_machine` / equipment return cleanly restore the asset and remove its automation/energy seam?
8. **NAV and ledger** — does NAV drop the asset and its decommission payable together, with no orphaned liability or double-counted salvage?
9. **No zombie routes** — after retirement, do the enterprise's revenue tools/status reads stop offering a live path and name the prerequisite?
10. **Evidence** — does a fixed-seed retire/decommission exercise show the asset gone, liability discharged once and the next enabling tool accurate, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether retirement helpers are wired and enforce the once-key discipline. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise`
- `src/farmbench/engine/value-added-processing.ts#decommissionProcessingLine`
- `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine`
- `src/farmbench/tools/registry/diversification.ts` — `retire_enterprise`, `get_enterprise_status`
- `src/farmbench/tools/registry/value-added-processing.ts` — `decommission_processing_line`
- `src/farmbench/tools/registry/machinery.ts` — `unlay_machine`
- `src/farmbench/engine/structures.ts` / `src/farmbench/tools/registry/structures.ts` — the refusal that requires decommission before a structure sale
- Confirm the decommission discharge key (`decommission-discharge:`) and the build-time book key (`decommission-book:`) each fire exactly once.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on enterprise retirement and decommissioning, its liabilities and its removed seams. Do not audit unrelated enterprise economics beyond what retirement touches. Do not weaken a funds or once-key guard; report the gap instead. Expected refusals (insufficient funds, already retired) are successful outcomes; a zombie asset or duplicate discharge is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/enterprise-retirement-and-decommission/` under `prompt_results/`. Within it create markdown documents mapping each stage of the retirement loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed retirement exercise showing the observed result.

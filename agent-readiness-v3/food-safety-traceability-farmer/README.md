# Agent-Readiness v3 Audit: The Food-Safety and Traceability Farmer

## Scope

This audit evaluates FarmBench for a single narrow strategy: a **saleability guardian** whose edge is clean product — passing residue tests, respecting drug withdrawal periods, and keeping lot lineage complete so no animal or crop sale is ever blocked. It asks whether the food-safety tech tree works end-to-end through the public tool surface across a 365-day season, not whether the whole farming life works.

In scope: treatment records and dose discipline, withdrawal clocks, residue testing and fines, lot identity and lineage, withdrawal/quarantine/residue sale gates, inspection defect reveals, chain-audit and verification evidence, and whether fixed-seed cash rewards clean product. Out of scope (per the prompt): ration formulation, breeding, housing, price strategy, farmer home life, and succession (except where a saleability decision directly changes them).

This is a NEW scenario (prompt 37); there is no v1/v2 folder for it. A related `agent-readiness-v2/certified-organic-ecosystem-farmer` folder was skimmed for context only. All findings below were derived from current source and seed-1 public-dispatcher probes.

## Method

1. Read all non-test `lat.md/*.md` docs and the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `compliance-trade`, `livestock-systems`, `livestock`, `marketing-channels`, `tool-domains`, `tool-catalog`.
2. Adopted the persona; used fixed seed `1` through `createRun` -> `createSession` -> `invokeTool` (Bun at `/workspace/.tools/bun`, workdir `/workspace/farmer-bench`). No live model provider.
3. Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement) behavior.
4. Verified against the section-4 source files by reading current code (no v1/v2 line numbers trusted).

Key seed-1 probes (public dispatcher unless noted):
- `buy_livestock` -> `manage_livestock action=treat` -> `get_observation` / `get_herd_status` -> `manage_livestock action=collect` -> `sell_product` -> `send_to_processing` -> `get_chain_audit` -> `verify_field`.
- Residue outcomes were driven through the real `sell_product` handler using a seeded inventory lot injected on the session (harness-level fixture, as in the repo's own unit tests) because early-season `collect` has no product units yet. The handler path, ledger posting, and result codes are the production ones.
- Dry-run probe confirmed `sell_product` previews residue outcomes with `stateChanged` preview only and no cash mutation.
- Withdrawal decay probe advanced 13 days through `end_phase`/`end_day` and watched `readiness.herdCare[].withdrawalTicks` fall 72 -> 68 -> 56 -> 44 -> 32 -> 20.
- Profit evidence taken from the published `docs/reference/scripted-year-baseline.json` (seed 1 loses 5,634,594 cents) plus the AGENTS/brief current-state context.

## FRESH bottom line

The food-safety **enforcement** core is live and settles real cash: treatment recording enforces dose/species/route discipline (`assessTreatmentPrecision`), withdrawal clocks tick down and hard-block `send_to_processing` (`WITHDRAWAL_BLOCKED`, verified), a seeded residue test fines 30,000 cents to the `fines`/`cash` ledger with a violation and buyer-standing loss on failure (`RESIDUE_REJECTED`, verified), quarantine blocks sales, grain inspection reveals dockage through `settle_elevator inspect=true`, and grade discounts pay settled lot value. Post-v2 fixes are intact: caller-supplied product prices are rejected, sale paths pay settled lot value, notices are deduplicated, and `dry_run` previews residue outcomes without touching cash.

What breaks the *saleability-guardian* premise now: **traceability is cosmetic** — `traceabilityComplete` only checks that a lot has a non-empty `id` and `productId`, no herd/field-to-lot lineage is modeled anywhere, so the foreign-matter branch is effectively dead and there is nothing for the agent to "keep complete" (FS-2). The **withdrawal period is caller-trusted**: passing `withdrawalTicks: 0` to `manage_livestock action=treat` records a zero-withdrawal course on a product whose label default is 48 ticks, bypassing both the withdrawal gate and residue risk (FS-1). **Chain audit cannot credit food-safety work**: no public tool marks `dairy-day/health-withdrawal` or `sell-or-dump` complete and `chainAuditReport` is advisory-only, so a scrupulous agent still sees those duties as missing and gains nothing (FS-3). Meat/egg sales are only probabilistically blocked on active withdrawal (FS-8), the residue test runs before the quarantine gate (FS-4), orientation of treatment detail is thin (FS-5), there is no proactive quarantine tool (FS-6), and verification checks are gated behind machinery and work orders (FS-9). Finally, no strategy is profitable: the reference 365-day seed-1 result loses ~$56k (FS-7), so the clean-product edge cannot be rewarded with profit.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FS-2 | High | NEW | Traceability is a two-field check with no lot lineage; foreign-matter risk branch is dead code |
| FS-1 | Medium | NEW | Caller-supplied `withdrawalTicks` (including 0) trusted, bypassing withdrawal and residue gates |
| FS-3 | Medium | NEW | No tool marks food-safety chain duties complete; chain audit advisory-only |
| FS-4 | Medium | NEW | Residue test evaluated before quarantine gate in `sell_product`; quarantined product can be fined |
| FS-7 | Medium | still-open | Profitability floor: gates are real cash but no fixed-seed strategy is profitable (~$56k loss seed 1) |
| FS-5 | Low | NEW | `get_herd_status` omits treatments/withdrawal; countdown buried in `observation.readiness.herdCare`; no residue read tool (dry_run mitigates) |
| FS-8 | Low | NEW | Meat/egg sales only probabilistically block withdrawal-active product (35% pass); self-enforcement required |
| FS-6 | Low | NEW | No public quarantine action; `manage_livestock action=quarantine` is a validation error |
| FS-9 | Low | NEW | `verify_field` requires a prior work order + machine + operator, gating food-safety-relevant checks |
| FS-10 | Low | NEW | Residue fine only posted when `cashCents >= fineCents`; partial settlement when cash is short |
| RES-1 | — | FIXED (verified) | Caller-supplied product prices rejected; sale paths pay settled lot value; `dry_run` previews residue with no cash mutation |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Treatment discipline](stage-2-treatment-discipline.md)
- [Stage 3 — Residue testing](stage-3-residue-testing.md)
- [Stage 4 — Traceability](stage-4-traceability.md)
- [Stage 5 — Sale gates](stage-5-sale-gates.md)
- [Stage 6 — Evidence](stage-6-evidence.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **High** — a core premise of the strategy is not implemented; the edge the agent is supposed to build cannot exist.
- **Medium** — a mechanic is real but gameable, mis-ordered, or gives no economic/evidentiary payoff to the intended behavior.
- **Low** — an observability gap, reachability friction, or advisory-only residual that does not block the loop.
- Status: **NEW** (found in this v3 audit), **still-open** (carried from prior remediation context, unresolved), **FIXED** (verified working in current code).

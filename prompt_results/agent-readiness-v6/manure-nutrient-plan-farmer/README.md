# Manure and nutrient-plan farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Physical manure loop (registered storage, nightly fill/overflow, direct application, haul, compost curing, finished-compost soil application) is live through current source. The defining compliance applicability gate now includes registered storage design capacity in the AU authority, so the CFO/MMP threshold is reachable. Fee collection is explicitly simulation-only; cadence enforcement is split between a live Night sweep and dead cadence helpers. No runtime success is claimed.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: MF-START-SWINE (400 CFO AU) + MF-START-APIARY (0 AU), no filed MMP, storage/manure compliance domains active; horizon: 365 days / four phases; annual MMP anniversary can fall inside or beyond the horizon.

## Method and evidence labels

Worked source-first over every symbol named in prompt section 4; then cross-checked the focused non-test lat.md docs, README.md and CHANGELOG.md. Prior v6 folder content was treated only as a lead; every finding status below is re-derived from current source. No bun test, full check chain, CLI dispatch, live model provider or fixed-seed dispatcher probe was executed (no operator authorization), so runtime is not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 3 | 2 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Plan and fees | Partially functional | [stage-2-plan-and-fees.md](stage-2-plan-and-fees.md) |
| 3 Storage | Partially functional | [stage-3-storage.md](stage-3-storage.md) |
| 4 Application | Partially functional | [stage-4-application.md](stage-4-application.md) |
| 5 Haul and compost | Partially functional | [stage-5-haul-and-compost.md](stage-5-haul-and-compost.md) |
| 6 Deadlines | Partially functional | [stage-6-deadlines.md](stage-6-deadlines.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. MF-01 — [Medium] MMP status advertises unconfigured cadence while a live Night sweep enforces it
2. MF-03 — [Medium] Generic filing fallback accepts caller-authored penalty rate and cap
3. MF-04 — [Medium] Storage overflow fine re-charges every night while generation continues

## Now-fixed since the prior v6 audit (source-verified)

- MF-06 (storage-AU authority)
- MF-07 (compost -> soil path)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

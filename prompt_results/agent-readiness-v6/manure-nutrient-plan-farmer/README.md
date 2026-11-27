# Manure and nutrient-plan farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The physical manure loop (priced registration, nightly fill/overflow, direct application, haul, compost curing, finished-compost soil application) is live through current source. The defining compliance premise is now reachable — current code adds registered storage design capacity to MMP animal units — but cadence/annual-update enforcement is only partly observable and several cadence helpers are dead. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. Storage/application/haul/compost tools have live handlers and Night callers; MMP filing is simulation-only; MMP late-penalty sweep and construction-review check are live in settlementSweepsNight; cadence helpers mmpPIndexUpdateDue/mmpSoilTestDue/mmpSoilSamplesRequired/mmpAnniversaryMonthDue/syntheticNmpThresholdEnforcementStatus have no production callers.
- **Economic viability:** Not demonstrated. Filing fees ($250 initial, $15/AU annual with $15 min/$500 cap), storage registration, overflow fines and haul freight are modeled, but no manure/MMP profitability band is published and no fixed-seed run was executed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md` §3 stages 1–7: orientation, plan and fees, storage, application, haul and compost, deadlines, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config: MF-START-SWINE (400 CFO AU) + MF-START-APIARY (0 AU), no filed MMP, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 3 | 3 |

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

1. MF-01 — MMP status advertises unconfigured cadence while a live Night sweep enforces it
2. MF-02 — Cadence helper set has no production caller
3. MF-03 — Generic filing fallback accepts caller-authored penalty rate and cap
4. MF-04 — Storage overflow fine appears re-chargeable every night while generation continues
5. MF-05 — MMP threshold is strict-greater-than while construction review is greater-or-equal

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

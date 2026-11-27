# Seedbed and plant-population farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Stand establishment is live: population/downforce/depth arguments feed plantingSeedbedFactor at completion, work orders bind through the scheduler, and growingCropValueCents is NAV-backed. Frost/crusting/replant advice is partly read-only and no season was run.

- **Technical support:** Partial-to-strong. seedRateSeedsPerAcre, plantingSeedbedFactor/downForceEstablishmentFactor, work-order binding/activation, crop stand creation, trafficability gates and NAV valuation all have live callers; replant triggers are partly advisory.
- **Economic viability:** Not demonstrated. Seed, machine/operator, establishment loss and replant effects are modeled, but no fixed-seed profitability result was probed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` §3 stages 1–7: orientation, populations, seedbed and downforce, planting settlement, early threats, stand value, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config fields with soil state, no stands, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 2 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Populations | Partially functional | [stage-2-populations.md](stage-2-populations.md) |
| 3 Seedbed and downforce | Partially functional | [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) |
| 4 Planting settlement | Partially functional | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) |
| 5 Early threats | Partially functional | [stage-5-early-threats.md](stage-5-early-threats.md) |
| 6 Stand value | Partially functional | [stage-6-stand-value.md](stage-6-stand-value.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. SP-01 — targetPopulation is advisory and capped without a binding emergence target on the completed stand
2. SP-02 — Plate/meter mismatch and cleanout claims are warnings, not enforced gates
3. SP-03 — timing-curves retains a legacy wrapper that hardcodes loam
4. SP-04 — Work-order fanout must preserve plant-effect fields across zones

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

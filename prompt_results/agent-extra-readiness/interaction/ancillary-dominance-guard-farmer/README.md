# Ancillary-dominance guard farmer - audit index

Prompt: `prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: ancillary income cannot dominate a season, yet capped calls still post
real cash.

Source-only audit. No app, dispatcher probe, model provider or test suite was
run; runtime claims are marked **not re-probed**.

## Verdict

**PARTIAL.** The suspected lockout is refuted for capped calls: a capped call
returns `OK`, so it is neither a rejection nor a strike, and strikes only count
rejected envelopes for the same tool+args within a phase
(`src/farmbench/runner/dispatcher.ts:1613-1620`). Caps themselves are real and
cumulative on the `record_ancillary_income` path
(`src/farmbench/tools/registry/finance.ts:2888-2897`). But the dominance guard is
not a guard: it returns a boolean that only gates a notice, and the paid amount
is already `min(capped, remainingCap, remainingSeasonCap)` regardless of it
(`finance.ts:2892-2897`). The custom-job-market settlement path applies the same
published caps with its own independent phase and season ledgers
(`src/farmbench/engine/custom-job-market.ts:390-412`), so the season ceiling can
be paid once per path.

Severity counts: 2 high, 2 medium, 2 low (see `findings-and-fixes.md`).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | partial |
| 2 | Offer enumeration | [02-offer-enumeration.md](02-offer-enumeration.md) | ready with caveats |
| 3 | Dominance guard | [03-dominance-guard.md](03-dominance-guard.md) | advisory only |
| 4 | Cap computation | [04-cap-computation.md](04-cap-computation.md) | partial |
| 5 | Capped settlement | [05-capped-settlement.md](05-capped-settlement.md) | ready with caveats |
| 6 | Rejection vs cap | [06-rejection-vs-cap.md](06-rejection-vs-cap.md) | ready |
| 7 | Three-strike lockout | [07-three-strike-lockout.md](07-three-strike-lockout.md) | ready with caveats |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial / not re-probed |

Ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Design sources

- `lat.md/enterprise-economics.md#Ancillary income`
- `lat.md/community-welfare.md#Owner work capacity`
- `lat.md/finance-night.md` (checked: no ancillary section)
- `lat.md/error-model.md`

## Key source files

- `src/farmbench/engine/ancillary-income.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/engine/custom-job-market.ts`
- `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`,
  `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/engine/finance-system.ts`

## Fixed setup for any future runtime probe

`--seed 1`, forced ruleset `realism_v1`, canonical opening `standard`, 365 days
(1,460 ticks). Not executed in this audit.

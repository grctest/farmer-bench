# Verification — Food-safety residue lab (re-run 3)

## Method

Source-first re-audit of the single `food_safety_residue_lab` service. Design intent was read from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality was re-derived by direct reads of the current `src/` tree, starting at `TOOL_REGISTRY` and following schema export, availability, dispatcher, handler, engine mutation, observation, ledger/scoring and invariants. No `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — read directly from the current source symbol and line.
- **source-derived** — arithmetic or control-flow consequence of source, not executed.
- **committed-artifact** — a dated repository file; evidence of a past state, not proof of today's behavior.
- **historical** — prior-report pointer only; cannot establish current status.
- **runtime-probed** — a fixed-seed dispatcher probe. None were run on this re-run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| `residueTestRequired`/`residueTestOutcome` are not registered tools | `food-safety.ts#residueTestRequired:42`, `#residueTestOutcome:132`; registry has only three lab tools | source-verified | Confirmed — L-1 remains open |
| Positive screen reachable and fine posted from state, once per lot | `food-safety-residue-lab.ts#runResidueTest:103-227` | source-verified | Confirmed — H-1 now-fixed |
| `fineCents` caller-forgery blocked | `food-safety-residue-lab.ts#FORBIDDEN_RESULT_ARGS:24`, `ignoredResultArgs:33` | source-verified | Confirmed |
| `cancel_residue_test` is a no-op on pending work | `food-safety-residue-lab.ts#cancelResidueTest:256-297` | source-verified | Confirmed — L-3 remains open |
| Withdrawal window and apiary gate are live | `food-safety.ts#herdWithdrawalActive:54`, `#apiarySaleBlocked:517`; `observability.ts:1445`; `markets.ts:747` | source-verified | Confirmed functional |
| Traceability gates every sale | `food-safety.ts#traceabilityComplete:310`; `registry-livestock-sales.ts:600` | source-verified | Confirmed functional |
| Fee/fine post once and blocked lots are not counted | `ledger.ts#postLedgerEntry:141`, `accountBalanceCents:203`; `scoring.ts#computeNav:757`, `#scoreFarmRun:968` | source-verified | Confirmed functional |
| Invariants survive tick / year boundary | `tick.ts#runTick:80` → `state/invariants.ts#assertStateInvariants:106` | source-verified | Confirmed wiring present |

## Changes from prior audit

- **H-1 resolved**: positive-screen generation, persisted fine and once-per-lot ledger posting are present in current `runResidueTest`; removed from open findings and retained as a now-fixed item.
- **No regressions found** in the gates, observation, fee/fine posting or invariant wiring on the current tree.
- **L-1 and L-3 re-confirmed** against current source and retained.

## Runtime and economics

No dispatcher probe was authorized or run, so no claim of runtime success is made. Fee (1,500¢) and fine (30,000¢) are rule-derived and post once from source; a fixed-seed season A/B would be required to establish economic viability, which remains **Not verifiable**.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — No High or Critical finding remains open; only Low drift.

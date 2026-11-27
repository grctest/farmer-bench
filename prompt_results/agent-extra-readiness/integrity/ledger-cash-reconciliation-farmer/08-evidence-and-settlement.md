# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

## Intended contract (docs)

`README.md:3-5` says the 365-day reference result is evidence, not a profitability claim, and `smoke` only checks CLI/phase plumbing. `lat.md/validity.md#Publication gates:9-11` says validity is evidence-driven; `lat.md/validity-evidence` and `lat.md/scoring.md#Season orchestration` bind evidence to results.

## What works

- `--seed 1` full-season probe drove 1460 `endPhase` ticks: 393 ledger postings, `mismatches: 0`, `finalFinanceCashCents = finalLedgerCashCents = 8240845`. Cash and ledger reconcile in the observed engine-driven year.
- The posting probe reconciled after every instrumented posting (`reconciled: true` at each of 4 steps), and the receivable probe reconciled at sign, delivery, and evening collection.
- The hub check is real when invoked: direct `assertStateInvariants` throws on a +1 cent desync (`--seed 1` hub probe).

## What is broken or missing for an AI agent

- **The check is advisory between Night closes.** On a desynced state, `endPhase(morning)` accepts it and `get_observation` succeeds; only `endPhase(night)` throws. The agent could post cash-affecting actions all day with no reconciliation signal until the next Night close.
- **No agent-facing evidence artifact exists.** The observation exposes no ledger-cash field (Stage 1) and no tool publishes a reconciliation boolean or the `trialBalanceCents` output. A text-only agent cannot cite "cash reconciled after posting X" from its tool results.
- **The 365-day evidence is engine-driven, not a provenance-bound score** — it is a probe (`probe-full-season.ts`) using `endPhase`, not a validity-sealed manifest; consistent with `README.md` calling the reference an artifact rather than a claim.
- `FARMBENCH_VALIDATE=always` is the only way to tighten cadence and it is operator-only (`settings.ts:159`), so the agent cannot choose strict checking.

## Fix

Publish a per-posting `cashReconciled` flag in tool results and `Observation`, persist a reconciliation summary in snapshots, and make the dispatcher enforce the equality so the 365-day evidence reflects every posting rather than Night closes only. Wire `closePeriod`/`trialBalanceCents` into the Night evidence record.

## Evidence citations

`README.md:3-5`, `lat.md/validity.md#Publication gates`, `lat.md/scoring.md#Season orchestration`; `src/farmbench/settings.ts:159`; `src/farmbench/engine/facade.ts#endPhase:266-268`; `--seed 1` `evidence/full-season-seed1.json`, `evidence/posting-seed1.json`, `evidence/receivable-seed1.json`, `evidence/hub-timing-seed1.json`.

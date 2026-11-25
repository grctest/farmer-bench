# Bin/silo steward farmer — agent readiness v6

## Overall verdict

**Partially functional.** Storage conditioning is broadly wired in current source: prep multiplier, aeration, transfer/capacity, wet-holding clocks, failed-bin spoilage, grade aging and all sale-outlet settlement have live callers and persisted state. Two issues remain: `get_storage_status` lets a caller override the seeded grain temperature used for the risk readout, and persona economics are not runtime-verifiable.

- Technical support: Partial — the conditioning loop is live, but the risk observation is caller-mutable.
- Economic result: Not verifiable — no fixed-seed run was executed; committed artifacts show seed 1 unprofitable and no storage band.

## Scope

One narrow strategy: a stored-grain guardian managing bin prep, wet-holding clocks, aeration to equilibrium and sound storage until sale over a 365-day horizon through the public surface. Out of scope: dryer fuel batches, elevator choice, contracts, bin capital acquisition, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Preparation | Partially functional | [stage-2-preparation.md](stage-2-preparation.md) |
| 3 Intake | Partially functional | [stage-3-intake.md](stage-3-intake.md) |
| 4 Holding | Partially functional | [stage-4-holding.md](stage-4-holding.md) |
| 5 Failure interaction | Partially functional | [stage-5-failure-interaction.md](stage-5-failure-interaction.md) |
| 6 Quality aging | Partially functional | [stage-6-quality-aging.md](stage-6-quality-aging.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **BS-10 (High):** `get_storage_status` at `src/farmbench/tools/registry/observability.ts:151-170` overrides seeded weather with a caller-supplied `grainTemperatureC`, so heating/mycotoxin risk can be made to read safe.
- **BS-08 (High, design):** no runtime proof of persona profitability or storage-specific band.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

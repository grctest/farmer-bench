# Pollination-service apiary farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial. Contract offers, acceptance, colony reservation, calibrated fee, bloom/harvest yield contribution and invariants are all live in current source and reach real handlers and ledger postings. Two defects block a clean loop: the `cancel_contract` handler is implemented but never routed by the public `manage_bees` dispatcher, and every pollination settlement is posted as a `contractor_expense`/`cash` credit (cash outflow) so a farm that owns and rents out its own colonies books the rental as a cost rather than revenue. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: establish colonies, list and accept seasonal pollination offers, place rented colonies on flowering fields, earn the calibrated per-hive fee, and rely on rented-colony pollination for crop yield rather than honey. Bees, honey processing, livestock depth, land expansion and processing are out of scope except where this strategy depends on them.

## Method and evidence

- Source-only audit. Read the prompt in full, the non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`, then traced current `src/` from `TOOL_REGISTRY` through `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler → engine mutation → Night → observation → ledger/NAV → invariants.
- Seed/ruleset/opening/horizon: none committed; no dispatcher probe was run. Runtime behaviour is **not re-probed**. Committed artifacts are dated evidence only (historical).
- Evidence labels: **source-verified** for everything traced in current source; **committed-artifact** for design docs; no **runtime-probed** claims. Prior audits were not used as authority.
- Symbol existence re-derived from current `src/`; all five symbols named in section 4 exist at their cited owners (see verification.md).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Contract exposure | Fully supported by source | [stage-1-contract-exposure.md](stage-1-contract-exposure.md) |
| 2 | Colony reservation | Partially functional | [stage-2-colony-reservation.md](stage-2-colony-reservation.md) |
| 3 | Fee authority | Fully supported by source | [stage-3-fee-authority.md](stage-3-fee-authority.md) |
| 4 | Yield contribution | Fully supported by source | [stage-4-yield-contribution.md](stage-4-yield-contribution.md) |
| 5 | Recurrence and invariants | Partially functional | [stage-5-recurrence-and-invariants.md](stage-5-recurrence-and-invariants.md) |

"Fully supported by source" means every applicable gate was traced in source; it is not a runtime-success claim.

## Top open issues

1. **F100-01 (High)** — `src/farmbench/engine/bees.ts#settleApiaryTick` posts every pollination settlement as `contractor_expense` debit / `cash` credit, so colony rental is a cash outflow even when the farm owns the rented colonies; the pollination-service enterprise has no revenue posting.
2. **F100-02 (Medium)** — `cancel_contract` is handled in `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` but `invokeApiaryTool` in `src/farmbench/tools/livestock/apiary.ts` routes only `offers`/`accept_contract`/`inspect_contracts`; the advertised recovery path is unreachable and colonies cannot be freed by the agent.
3. **F100-03 (Low)** — `manage_bees` published description does not disclose `inspect_contracts`/`cancel_contract` or the offer/hive argument names, so the contract sub-API is undiscoverable through the provider-visible surface despite the schema admitting the keys.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

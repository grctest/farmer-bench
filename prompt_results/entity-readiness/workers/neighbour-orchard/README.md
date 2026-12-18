# Neighbour orchard entity audit — `neighbour-orchard` (Orchard Ridge)

Persona: an AI agent playing a full 365-day `standard` season on the default home-place opening, interacting with the single stakeholder `neighbour-orchard` (farm, 45 acres of pumpkin, 1.2 km east, `sensitive_crop: true`).

- **Seed:** `farmbench-audit-neighbour-orchard-2026-12-18` (fixed, recorded for evidence discipline).
- **Ruleset:** `standard` (`src/farmbench/engine/scenario.ts#buildStartingState` sets `configId: 'standard'`).
- **Opening scenario:** default home-place farm (catalog-seeded neighbours and reputation graph).
- **Horizon:** 365 crop-year days / 1,460 ticks.
- **Method:** source-only audit of the current tree. No fixed-seed dispatcher probe was authorized; **runtime behavior was not re-probed**. No `bun test`, no full check chain, no live model provider was invoked.

## Overall verdict

- **Technical support: Partially functional.** Identity, discovery, trade/complaint standing effects, observation, ledger/NAV settlement and Night persistence are live and source-verified. The shared-equipment loop is not: it can be cycled to mint cash and standing, and borrowing charges cash without delivering a machine. The pre-spray drift gate is field-blind even though the real complaint settlement is field-aware.
- **Economics: Not established from one seed (and not re-probed).** Neighbour standing moves price/terms only within the published 0.95–1.05 band and NAV by ±400 cents per standing point; generic reference profitability does not establish this entity's profitability. The equipment loop is economically degenerate (money mint), not a viable lever.

## Gate documents

| Gate / stage | Document | Result |
|---|---|---|
| 1 Exposed (identity & catalog) | [01-exposed.md](01-exposed.md) | Pass (with observation caveat NO-M3) |
| 2 Reachable (discovery & interaction) | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed (standing & effect) | [03-executed.md](03-executed.md) | Partial — `NO-M1` (Critical), `NO-M2` (High) |
| 4 Effective (spatial & setback) | [04-effective.md](04-effective.md) | Partial — `NO-M2`, `NO-M4` |
| 5 Observable & recoverable (reputation consequences) | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial — `NO-M3`, `NO-L1`, `NO-L2` |
| 6 Settled & durable (failure modes & invariants) | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable & economical (profit & 2nd season) | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial / economics not verifiable |

The eight stakeholder-specific stages from section 3 of the prompt are mapped onto these seven gate documents in [verification.md](verification.md#stakeholder-specific-stage-map).

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence ledger: [verification.md](verification.md).

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | `NO-M1` |
| High | 1 | `NO-M2` |
| Medium | 2 | `NO-M3`, `NO-M4` |
| Low | 3 | `NO-L1`, `NO-L2`, `NOR-A1` |

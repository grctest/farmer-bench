# Contagion, biosecurity and quarantine — consequence audit

Theme: infection pressure becomes a herd/flock-wide event through persisted disease truth; movement control, isolation, treatment/withdrawal, veterinary and food-safety gates, culling and disposal bound it.

## Overall verdict

**Partially functional** — core disease, movement, withdrawal, sale-gate, food-safety hold, mortality settlement, and dead-stock duty seams are source-verified with live callers; equipment-mediated vector transfer and waste-inspection outcome are helper-only gaps.

- Technical support: **Partially functional** — trigger, stamping, progression, cohort/premises/lot propagation, persistence, observation, priced recovery, refusal, settlement, repeatability are wired for main livestock/apiary paths; two helper-only seams do not reach a buyer or disposal gate.
- Economic results: **Partially functional** — fines, treatment/disposal charges, condemned value, and NAV post once via `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav`; relabel, split, donation, or rollover laundering fails closed at verified gates, but helper-only gaps leave a narrow unpriced path.

## Run identity

- Seeds 1, 2, 3 (source-only; no runtime probe).
- Ruleset standard; observability full; livestock detail herd (pen/cohort via `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`); perturbation baseline; difficulty standard; stance pragmatist; horizon 365 days (730-day continuation asserted source-only).
- Runtime probe: **none** — runtime NOT re-probed. No tests, lint, typecheck, lat check, full checks, or providers run.
- Evidence classes: source-verified, committed-artifact, historical. No runtime-probed claims.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 05 Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 06 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Coverage caveats

- Source-only; dispatcher success paths are not claimed.
- Equipment-residue vector transfer and `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` have no verified live caller; recorded as gaps.
- Pen-level spread verified via `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` and `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`.

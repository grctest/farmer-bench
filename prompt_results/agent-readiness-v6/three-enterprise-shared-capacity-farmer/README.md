# Three-enterprise shared-capacity farmer - agent readiness audit

Narrow strategy audited: three activated enterprises (e.g. dairy, greenhouse, apiary) competing for one labour pool, one cooler and one power budget in the same season.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Enhancement pass: 2 confirmed, 0 corrected, 0 invalidated, 1 new finding (generator fuel is paid twice per litre). Capacity is genuinely one shared, state-derived pool, and the scheduler arbitrates across enterprises with a starvation guard. The unresolved gap is accounting: shared-asset fuel and wear are posted once at farm level with no per-enterprise attribution, so the three enterprises cannot see their own true cost.

## Technical vs economic result

- Technical: shared pool derivation (`capacityResourcesForState`) and per-enterprise round-robin are wired (`work-orders.ts:1489-1508`). Pause/resume states and resume ranking exist.
- Economic: not verified by a run. Without per-enterprise cost allocation, per-enterprise profit is not measurable from the ledger; the farm total may still be correct (but see NEW-01: the fuel total itself is double-charged).

## Index

| File | Stage |
| --- | --- |
| [stage-1-activation.md](stage-1-activation.md) | Activation |
| [stage-2-shared-capacity.md](stage-2-shared-capacity.md) | Shared capacity |
| [stage-3-arbitration.md](stage-3-arbitration.md) | Arbitration |
| [stage-4-shared-asset.md](stage-4-shared-asset.md) | Shared asset |
| [stage-5-settlement.md](stage-5-settlement.md) | Settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Verification record |

Evidence labels: source-verified (file:line) / committed-artifact / runtime-probed / historical.

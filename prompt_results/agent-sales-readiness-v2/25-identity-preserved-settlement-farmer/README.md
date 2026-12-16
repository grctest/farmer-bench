# Identity-preserved settlement — agent-readiness audit

Lens: conforming IP lots earn a capped premium, failed lots are discounted or rejected, and
identity gates fail closed. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The IP settlement is live and gated: `settle_specialty_contract`
rebuilds identity from persisted state, refuses on any failed gate, caps the premium at 500 c/bu and
posts the result to cash through a balanced ledger entry. The main gaps are evidence quality: the
isolation gate is self-certified by `record_isolation`, and the gate aggregate folds a
string-valued `cleanoutEvidence` into a boolean AND.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Terms/deadlines surface; gate state needs `sample_lot`. |
| 2 | Contract and tools | [02-contract-and-tools.md](02-contract-and-tools.md) | Seven specialty tools are registered in the grid. |
| 3 | Identity gates | [03-identity-gates.md](03-identity-gates.md) | Gates fail closed; cleanout evidence folded as string. |
| 4 | Premium | [04-premium.md](04-premium.md) | `ipPremiumCents` is capped at 500 c/bu and paid. |
| 5 | Failed lot | [05-failed-lot.md](05-failed-lot.md) | Failed gates reject with zero; canola feed diversion discounts. |
| 6 | Gate independence | [06-gate-independence.md](06-gate-independence.md) | Each gate independently blocks premium. |
| 7 | Settlement path | [07-settlement-path.md](07-settlement-path.md) | Cash posted by `postSpecialtySettlement`. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Reachable in a seeded year via contract rail. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.

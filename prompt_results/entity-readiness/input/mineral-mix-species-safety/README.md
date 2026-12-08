# Mineral mixes and species safety (`mineral-mix`, `sheep-mineral`) — entity readiness audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; findings are source-derived.

## Overall verdict: **Partially functional**

(original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged. Enhancement pass counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new (NEW-01, Medium: the Night copper dose re-applies poisoning without the vet bill).)

- **Technical support: Functional for the core safety loop.** Cattle mineral fed to sheep is refused by default, and when an agent forces it (`allowHazard: true`) the engine computes a dose-based copper assessment, stamps a 28-day per-head withdrawal, posts a vet bill, and the sale gate blocks product until the withdrawal clears. `sheep-mineral` is a clean recovery SKU.
- **Economic result: Not evidenced.** Mineral prices and copper coefficients are provisional; no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-purchase.md](./stage-02-purchase.md) | 2 purchase |
| [stage-03-species-gate.md](./stage-03-species-gate.md) | 3 species gate |
| [stage-04-toxicity-withdrawal.md](./stage-04-toxicity-withdrawal.md) | 4 toxicity and withdrawal |
| [stage-05-recovery.md](./stage-05-recovery.md) | 5 recovery |
| [findings-and-fixes.md](./findings-and-fixes.md) | Findings |
| [verification.md](./verification.md) | Verification |

## Headline findings
- **MIN-01 (Medium)** Copper composition is engine-only (`FEED_COMPOSITION_CATALOG`), not a catalog product field, so the agent cannot read the copper level from catalog or status output.
- **MIN-02 (Low)** `assessCopperPoisoning` returns `poisoned: true` with zero withdrawal/severity when head or kg is non-positive, a latent edge.
- **MIN-03 (Medium)** Economics not evidenced.
- **NEW-01 (Medium, enhancement pass)** The Night copper dose re-applies poisoning without the vet bill posted by the handler.

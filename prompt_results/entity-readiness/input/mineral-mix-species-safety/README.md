# Mineral mixes and species safety (`mineral-mix`, `sheep-mineral`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** Both SKUs exist and are purchasable; the default feed path refuses cattle mineral on sheep; `assessCopperPoisoning` derives a dose-based toxicity from species, product and kg/head; `applyCopperPoisoning` writes health, deaths and a 28-day withdrawal that the sale gate reads; `sheep-mineral` is a clean recovery SKU. Two settlement gaps remain: the minerals action has no same-day dose dedupe, and copper deaths drop herd head/value without the shared livestock write-off entry.
- **Economic result: Not evidenced.** Both rows are `estimate/low` and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-purchase.md](./stage-02-purchase.md) | 2 purchase |
| [stage-03-species-gate.md](./stage-03-species-gate.md) | 3 species gate |
| [stage-04-toxicity-withdrawal.md](./stage-04-toxicity-withdrawal.md) | 4 toxicity and withdrawal |
| [stage-05-recovery.md](./stage-05-recovery.md) | 5 recovery |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| MIN-01 | Medium | `manage_livestock action=minerals` re-applies the copper dose on every same-day call: no `copperDoseStampKey` check, so health, deaths and the vet bill repeat while the feed/night paths dedupe. |
| MIN-02 | Medium | Copper deaths reduce herd head and `valueCents` but post no `livestockWriteOffEntries`, so the `livestock` ledger account is left overstated against herd value; only the vet bill posts. |
| MIN-03 | Low | Copper composition and species scope live only in the engine `FEED_COMPOSITION_CATALOG`; the catalog rows carry no copper level, so the products' distinctness is not catalog authority. |

Counts: 0 Critical / 2 Medium / 1 Low, all **source-verified**. The prompt-note F-01 (no withdrawal/vet stamp under `allowHazard`) is **not re-reported as open**: the current feed path posts the vet entry and stamps withdrawal through `applyCopperPoisoning`.

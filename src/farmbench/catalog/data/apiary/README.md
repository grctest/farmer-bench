# Apiary Catalog

| File                         | Purpose                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------ |
| [apiary.json](./apiary.json) | Defines colony limits, forage/nectar periods, and apiary operating parameters. |

`catalog/apiary.ts` validates the bundled profile. The engine uses it to constrain colony management, pollination services, and honey production; calibration and lifecycle coverage remain tracked in the programming plan.

`hive_value_cents` (25,000) is the one-time acquisition debit and full-condition basis. The persisted `valueCents` is the health/population-discounted residual (20,000 at the 80% opening health), recomputed each tick from population, health and siting hazard. `pollination_fee_cents_per_colony` (5,000) is legacy/superseded: live contract offers derive the calibrated 6,500–9,000¢ band midpoint (7,750¢) with a seeded bid factor and keep that provenance on the offer.

**Plan fit:** [Plan 17 §5](../../../../../plans/17-implementation-spec.md); canonical pollination behavior is in [Plan 24 §7.2](../../../../../plans/24-canonical-spec.md), with broader domain design in Plan 06.

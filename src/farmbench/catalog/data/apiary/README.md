# Apiary Catalog

| File                         | Purpose                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------ |
| [apiary.json](./apiary.json) | Defines colony limits, forage/nectar periods, and apiary operating parameters. |

`catalog/apiary.ts` validates the bundled profile. The engine uses it to constrain colony management, pollination services, and honey production; calibration and lifecycle coverage remain tracked in the programming plan.

**Plan fit:** [Plan 17 §5](../../../../../plans/17-implementation-spec.md); canonical pollination behavior is in [Plan 24 §7.2](../../../../../plans/24-canonical-spec.md), with broader domain design in Plan 06.

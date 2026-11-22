# Animal Catalog

| File                           | Purpose                                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| [animals.json](./animals.json) | Defines livestock types and their production, care, and starting-state parameters. |

`catalog/animals.ts` validates this file before livestock state is initialized. The profiles are consumed by the livestock engine; they do not imply that every husbandry parameter is calibrated.

The `manure_facilities` entries describe fixed design capacity, confinement classification, and species-stage animal-unit factors used for scenario MMP applicability. These user-supplied values remain low-confidence pending independent review; facility construction and purchase economics are not implemented.

**Plan fit:** [Plan 17 §5](../../../../../plans/17-implementation-spec.md) defines catalog validation; livestock scope is in [Plan 24 §11](../../../../../plans/24-canonical-spec.md) and Plan 05.

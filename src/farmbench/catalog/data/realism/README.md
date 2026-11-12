# Realism and Calibration Inputs

These files hold provenance-tagged parameters for operational rules that do not belong in the crop, market, or equipment schemas. `catalog/realism.ts` loads and validates the entries; engine modules read the relevant profiles. Values remain estimates or provisional wherever their source/confidence metadata says so.

| File                                                   | Domain                                      |
| ------------------------------------------------------ | ------------------------------------------- |
| [calibration.json](./calibration.json)                 | Equipment calibration.                      |
| [calibration_review.json](./calibration_review.json)   | B2 deviation decisions and acceptance.      |
| [community.json](./community.json)                     | Community and cooperative context.          |
| [events.json](./events.json)                           | Event magnitude and staging multipliers.    |
| [grading.json](./grading.json)                         | Commodity grades and quality adjustments.   |
| [husbandry.json](./husbandry.json)                     | Livestock care and husbandry.               |
| [insurance.json](./insurance.json)                     | Crop insurance parameters.                  |
| [labels.json](./labels.json)                           | Product label restrictions.                 |
| [leases.json](./leases.json)                           | Lease terms and land-use rules.             |
| [lenders.json](./lenders.json)                         | Lender and credit constraints.              |
| [non_crop_insurance.json](./non_crop_insurance.json)   | Coverage for non-crop assets.               |
| [pests.json](./pests.json)                             | Pest pressure and treatment parameters.     |
| [regulations.json](./regulations.json)                 | Regulatory and filing requirements.         |
| [safety.json](./safety.json)                           | Farm safety rules and hazard parameters.    |
| [seed_skus.json](./seed_skus.json)                     | Seed products and crop-specific input data. |
| [specialty_contracts.json](./specialty_contracts.json) | Specialty crop contract terms.              |
| [tax.json](./tax.json)                                 | Tax assumptions and rates.                  |
| [waste.json](./waste.json)                             | Waste handling and collection rules.        |
| [wellbeing.json](./wellbeing.json)                     | Household health and well-being parameters. |

**Plan fit:** the evidence and calibration discipline is described in Plan 19; implementation and remaining acceptance are tracked in [Plan 18](../../../../../plans/18-programming-todo-plan.md). Canonical behavior takes precedence under [Plan 24](../../../../../plans/24-canonical-spec.md).

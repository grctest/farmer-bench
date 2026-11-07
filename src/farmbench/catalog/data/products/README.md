# Product Catalog

| File                                         | Purpose                                               |
| -------------------------------------------- | ----------------------------------------------------- |
| [manifest.json](./manifest.json)             | Lists product-category files included in the catalog. |
| [bee_supply.json](./bee_supply.json)         | Apiary supplies.                                      |
| [feed.json](./feed.json)                     | Livestock feed products.                              |
| [fertilizer.json](./fertilizer.json)         | Fertilizers and nutrient inputs.                      |
| [fuel.json](./fuel.json)                     | Fuel products.                                        |
| [livestock.json](./livestock.json)           | Animal and livestock-related products.                |
| [soil_amendment.json](./soil_amendment.json) | Soil amendments.                                      |
| [utility.json](./utility.json)               | Utility and other operational supplies.               |

The product records provide IDs, units, prices, and category-specific purchasing data used by input, inventory, and livestock workflows. `catalog/products.ts` validates categories and cross-references.

**Plan fit:** catalog structure is specified in [Plan 17 §5](../../../../../plans/17-implementation-spec.md); product use connects to Plans 04, 05, 07, and 09.

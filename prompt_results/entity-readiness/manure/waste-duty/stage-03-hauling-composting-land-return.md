# Stage 3 - Hauling, composting and land return

## Verdict: fully functional (shared, out of waste scope)

Hauling, composting and land return belong to the manure storage seam. For the
waste-duty entity the relevant connection is that `collect_waste` and
`contain_spill` charge the published duty cost, not that they move nutrients.

## Evidence matrix

| Gate | Subject | Waste relevance | Source | Evidence |
| --- | --- | --- | --- | --- |
| Executed | `collect_waste` | records pickup and charges `container_return` | `registry/operations.ts:167-216` | source-verified |
| Executed | `contain_spill` | records containment and charges a duty | `registry/operations.ts:297-357` | source-verified |
| Executed | storage/compost | handled by the storage seam | `manure-storage.ts:742-1111` | source-verified |

## Trace

- `collect_waste` always charges `container_return` at pickup, regardless of
  which duty actually accumulated (`registry/operations.ts:199-204`).
- `contain_spill` charges `spill_cleanup` by default, or a named disposal duty
  (`chemical_disposal`, `used_oil`, `tyres_batteries`, `plastic_twine`).
- Manure mass movement itself is audited in the stockpile and compost-windrow
  documents.

# Stage 11 - Death, disposal and disease failure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | 0.005/day removes fish from the pond count | source-verified |
| No cash from dead fish | harvest sells only survivors in inventory; dead fish never become inventory | source-verified |
| Durable failure | water-quality collapse/drought reaches health, grade and harvest weight | source-verified (fields) |
| Rollback | harvest/sale after season-end is refused by the season gate | source-verified |

## Findings

- FP-F03 (residue path) is the only open note.

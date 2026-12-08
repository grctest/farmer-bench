# Stage 3 — Species mapping

Trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back, or no-op?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Species mapping | `registry-livestock-sales.ts#speciesForLivestockProduct` (118-145) | source-verified | Works |
| `piglet` mapping | line 129-130 → `swine` | source-resolved | Works |
| `beef-calf` mapping | line 131-133 → `beef_cow_calf` | source-verified | Works |
| Multi-species ids | `speciesIdsForLivestockProduct` (147-160) | source-verified | Works |
| Coverage guard | `isMappedLivestockProduct` (173-178) | source-verified | Works |
| `weaned_piglet` alias | line 140-141 | source-verified | Unreachable via catalog (also `weaned_lamb`, 138-139) |

## Trace

`piglet` maps to `swine`; `beef-calf` maps to `beef_cow_calf`. An unmapped id returns `null`, and `sellLivestockProduct` then refuses with `INVALID_SALE` "no source species mapping" (454-463) rather than falling back to beef-calf or settling cash for nothing. `honey_extracted` is the only explicit non-animal exemption (168-170).

## Agent view

- **Works:** no silent misroute to beef-calf; failure is explicit.
- **Broken:** the `weaned_piglet` case has no matching catalog product, so it is a dead alias.
- **Fix:** remove the dead alias or add a catalog row.

# Step 4 — Keep frozen values frozen

All frozen anchors were verified present with their original values and remain untouched. [source-verified]

| Anchor | Location | Frozen role |
|---|---|---|
| `DAYS_PER_CROP_YEAR = 365` | `core/calendar.ts:12` | crop-year stride; now also used by `catalog/crops.ts` |
| `PHASE_WINDOWS` | `engine/clock.ts:20` | 6–12 / 12–17 / 17–21 / 21–6; rounds 5/4/4/… |
| `CANONICAL_SYSTEM_ORDER` | `engine/tick.ts:26` | byte-for-byte tick order |
| `RNG_STREAMS` | `core/rng.ts:7` | seeded stream names |
| `ERROR_CODES` | `core/errors.ts:18` | closed code vocabulary |
| `CANONICAL_TOOL_ERROR_CODES` | `tools/tool-codes.ts:31` | canonical result-code set |

`lat.md/design-decisions.md#Hash order` forbids reordering any of these; no reordering is proposed. The `catalog/crops.ts` extraction preserved the comparison operators and the error message text semantics (`1-${String(DAYS_PER_CROP_YEAR)}`), so its golden observable value is unchanged. [source-verified]

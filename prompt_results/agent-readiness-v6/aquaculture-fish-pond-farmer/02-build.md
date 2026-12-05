# 14 Stage 2 — Build
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Check | Evidence | Symbol | Class/Verdict |
|---|---|---|---|
| Tool | `build_fish_pond` crop-animal-expansion.ts:469-508, order 149, M/A/E, domain livestock; description: "owned, unoccupied field… acres equal to full field acreage" | `build_fish_pond` | source-verified |
| Handler→engine | invoke passes `fieldId/field_id`, `numberArg(acres,1)` → `buildFishPond(state,fieldId,acres,clock)` :480-485 | `buildFishPond` animal-enterprises.ts:1118 | source-verified |
| Eligibility | unknown field→UNKNOWN_FIELD :1132; **parcel check only if parcel record exists**: `if (parcel !== undefined && parcel.tenure !== 'owned') → FIELD_NOT_OWNED, enablingTool buy_land` :1133-1142; field-use block (fishPondFieldBuildBlock) :1143-1150; already ponded → FIELD_ALREADY_PONDED :1151; acres>field → CAPACITY_EXCEEDED :1154; acres≠field acres → VALIDATION_ERROR with details+`get_field_status` enabling :1155-1167; pond limit 20 (`MAX_FISH_PONDS` :134, check :1128) | `buildFishPond`, `fishPondFieldBuildBlock` :336 | **F14-02 (new, Medium): advertised "owned" condition is bypassed when `state.land.parcels` has no record for the field's parcelId** — a leased/unrecorded field qualifies contrary to description |
| Capital/ledger | capital = acres×400,000 (`POND_CAPITAL_CENTS_PER_ACRE` :52); insufficient → INSUFFICIENT_FUNDS + `borrow_operating_line` :1169-1175; posts debit equipment / credit cash :1186-1189, cash resynced via `accountBalanceCents` :1200 | `postLedgerEntry` | pass (exactly-once pattern) |
| IDs/structure | pond id `uniqueNoticeId('POND-${year}-${n}',[...structures,...ponds])` :1177-1180 (collision-safe vs both collections); structure appended with `resaleValueCents=capitalCents, condition 100` :1202-1212 → NAV-visible asset | structure entry | pass |
| Success response | `{acres, pondId, enablingTool:'stock_fish_pond'}` :490-494 — correct next-step hint | invoke | pass |
| Scheduler/Night | none at build (synchronous mutation) | — | pass |

Recovery: all rejections return input state unchanged (handler returns `{state, code}` :496-506) with enablingTool where the engine supplies one. Negative case for F14-02 proposed in findings.

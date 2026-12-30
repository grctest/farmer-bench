# 11. Failure modes and recovery

## Verdict: Partially functional

## Evidence matrix

| Failure | Code | Recovery | Evidence (source-verified) |
|---|---|---|---|
| Duplicate build | `DUPLICATE_ID` | choose a new id | `operations.ts:668` |
| Overfill | `CAPACITY_EXCEEDED` / `UNSAFE_STORAGE` + `storageOverflowBu` | build more capacity / sell | `storage.ts:3290`, `:790` |
| Interrupted cure | none | none | No cure state/timer exists — **RC-02** (nothing to interrupt) |
| Frost / heat | `ROOT_FROST_EXPOSURE`; warm-holding multiplier | `protect_clamp`, `configure_root_store`, sell | `crop-quality.ts:505`, `:1245`; `agronomy.ts:2409` |
| Failed store intake | none | `repair_structure` via construct | **RC-03** — no gate; **RC-06** reachability |
| Unit mismatch (cwt vs bu) | `INVALID_ROOT_UNIT` / `INVALID_ROOT_STRUCTURE` / `NON_ROOT_CROP` | use a root unit / root store | `storage.ts:3116-3140`, `:3270`, `:760` |
| Grain into root store | `NON_ROOT_CROP` | sell grain / use `store_grain` | `storage.ts:3120` |
| Double sale of cellar | `UNKNOWN_STRUCTURE`; in-use `PRECONDITION_FAILED` | — | `structures.ts:239`, `:265` |
| Double sale of lot | `INSUFFICIENT_INVENTORY` / `RangeError` from `sellSpotLot` | re-quote remaining lot | `engine/markets.ts:1011-1018` |
| Out-of-band clamp hold | `INVALID_CLAMP_HOLD_DAYS` | choose 10–30 | `storage.ts:3206` |
| Unpriced/refused lot | `CROP_QUALITY_REFUSED` | dispose/regrade | `market-sale-paths.ts` |

## Invariant coverage

- `assertStateInvariants` runs on post-invoke state (`runner/dispatcher.ts:1660`) and on ticks (`engine/tick.ts:122`).
- `assertStorageAssignments` (`invariants.ts:918`) conserves root weight by same-unit occupancy vs capacity, and refuses unknown structures.
- There is **no** invariant that a failed cellar must decay at ≥ healthy rate, and no invariant preventing intake into a failed structure (**RC-03**).
- Double sale is structurally prevented because the lot/structure is removed or decremented in the same mutation; no duplicate id path exists for auto IDs.

## Recovery paths that are missing / weak

- Interrupted cure: impossible to trigger because no cure phase (**RC-02**).
- Failed cellar: intake is allowed and observation says healthy, so an agent cannot see it needs repair (**RC-03**); repair friction (**RC-06**).
- Fix by adding: a `STRUCTURE_FAILED` gate on `store_root_crop`, a failed-cellar observation status based on `structureProvidesService`, and a direct repair path.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: most rejection codes are specific and non-destructive; cure and failed-cellar recovery gaps

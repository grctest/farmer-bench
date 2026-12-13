# Stage 3 - Intake

**Verdict: Partially functional. `store_grain` enforces capacity, moisture spread and handling class; `manage_storage action=move` enforces capacity but skips the mixing gate (BIN-01).**

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `store_grain` | `storage.ts:2402` | source-verified |
| Exposed | `manage_storage action=move` | `storage.ts:1861-2078` | source-verified |
| Reachable | catalog handling profile | `GRAIN_HANDLING_PROFILE_UNAVAILABLE` (`storage.ts:2178-2184`) | source-verified |
| Reachable | destination capacity | `UNSAFE_STORAGE` with overflow haul plan (`:1963-2007`, `:2623-2643`) | source-verified |
| Effective | bushel/root units | `rootQuantityCwt` (`storage-logistics.ts:145-149`), `rootMoveResult` (`storage.ts:1889-1896`) | source-verified |
| Effective | transfer semantics | `transferGrainLot` (`storage-logistics.ts:932-963`): no-op on same bin, capacity check, co-storage stamp clearing | source-verified |
| Effective | moisture/handling mixing at `store_grain` | `binMixingDecision` (`storage.ts:2672-2694`, engine `storage-logistics.ts:1190-1233`) | source-verified |
| Effective | mixing NOT checked on `move` | `moveStorageLot` has no `binMixingDecision` call (`:1861-2078`) | source-verified |
| Effective | wet-holding clock stamped at entry | `storageQualityAtBinEntry` (`:1918-1922`, `:2047-2058`) | source-verified |
| Effective | overflow recovery | ranked haul destinations in the refusal (`:1969-2006`) | source-verified |
| Idempotent | same-bin move returns `moved: false` | `:1923-1956` | source-verified |
| Settled | co-storage isolation cost once | `postOnceKeyedLedgerEntry` (`:2036-2054`) | source-verified |
| Observable | refusal data names moisture, residents, spread | `:2694-2706` | source-verified |
| Runtime | an intake season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| `store_grain` refuses a moisture-spread mix | `BIN_MOISTURE_SPREAD` (`storage-logistics.ts:1220-1227`) reached from `storage.ts:2685-2694` | source-verified |
| `store_grain` refuses a handling-class mix | `BIN_HANDLING_CLASS_MISMATCH` (`:1197-1210`) | source-verified |
| `move` re-homes without those checks | `transferGrainLot` only checks capacity (`:945-954`) | source-verified |
| Move clears stale co-storage stamps | `clearCoStorageStamps` (`:960-962`, `storage.ts:2047-2058`) | source-verified |
| Capacity uses raw stored quantity across units | `storedQuantityInStructure` sums any-unit lots (`:783-792`) | source-verified |

## Gaps

- **BIN-01 (Medium):** `manage_storage action=move` bypasses the moisture-spread and handling-class gate that `store_grain` enforces, so a wet grain lot can be moved into a dry bin (or oilseed into grain) without the documented rejection. The Night then prices the resulting mixing spoilage, but the agent never gets the refusal the other path would give. Fix: call `binMixingDecision` in `moveStorageLot` with resident moistures/handling classes before `transferGrainLot` (same inputs as `store_grain`).
- `storedQuantityInStructure` sums quantities regardless of unit, so a root-weight lot in a bushel bin could consume bushel capacity as if its unit matched; the root path is redirected earlier (`rootMoveResult`), so this is noted, not counted.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

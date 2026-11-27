# Stage 1 — Identity, catalog and acquisition

**Evidence class: `source-verified` throughout unless noted. Runtime behavior: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock` registered once, phase M/A/E, domain `livestock`, provider-visible (no `placeholder`), generated closed schema via `TOOL_REGISTRY` fallback. |
| Reachable | PASS | No `available` predicate; `availableToolsForState` keeps it before any herd exists; cash + housing caps gate success. |
| Executed | PASS | `invokeTool` → `manageLivestock`/`buyLivestock` → `postLedgerEntry` + herd creation. |
| Effective | PARTIAL | Herd, stable IDs, cash debit and inventory/head count are real; **6-head floor absent**; `createLivestockSystem` is not the creator. |
| Observable / recoverable | PASS | `UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` return unchanged state. |
| Settled / durable | PASS | Balanced `livestock`/`cash` posting; `finance.cashCents` re-derived from ledger; genetics rows appended. |
| Repeatable / economical | UNVERIFIED | No fixed-seed probe authorized. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `buy_livestock`, domain `livestock`, action `buy`, phase `M/A/E` — `src/farmbench/tools/livestock/livestock.ts:23-33`. Handler args: `speciesId|species`, `head|headCount`, `housing` (`confined`/`range`), `housingId`, optional `daysBred`, `counterpartyId` — `registry-livestock-sales.ts:1119-1144`, `1192-1227`, `1256`. |
| Registration / availability | `TOOL_REGISTRY` assembled once from `livestockToolEntries` — `src/farmbench/tools/registry.ts:179`, `:380-429`; name uniqueness asserted `:432-441`; `providerVisibleTools()` hides only `placeholder` — `:520-522`; `availableToolsForState` filters phase, `available`, `prerequisite`, livestock-only set — `:498-517`. |
| Dispatch validation / normalization | `validateToolArgs` — `runner/tool-validation.ts:39`; `normalizeToolArgKeys` with `TOOL_ARG_ALIASES` — `tools/registry-types.ts:206,276`; `invokeTool` — `runner/dispatcher.ts:798`, `invokeToolCore` `:881`. |
| Handler | `buyLivestock` — `tools/livestock/registry-livestock-sales.ts:1113-1416`; `canonicalSpeciesId` maps `beef`/`cow`/`beef_cow` → `beef_cow_calf`, distinct from `dairy`→`dairy_cow` and literal `feedlot` — `:1074-1111`. |
| Engine mutation | Creates `herdId = createId('herd', nextSequenceNumber('herd', state.livestock))` — `:1284`; new herd with `valueCents`, 3-day starter feed/water reserves, `housing`, `premisesId` — `:1285-1328`; appends bounded genetics `replacement` rows — `:1342-1357`; optional `parturition` scheduled item — `:1358-1378`. |
| Scheduler / Night caller | None for acquisition (synchronous tool). `createLivestockSystem` is the **daily tick system** (`engine/livestock.ts:331-682`), not a herd factory; the prompt's symbol mapping is mis-stated (see BC-10). |
| Persisted state + invariants | `FarmState.livestock`, `genetics`, `scheduled`, `ledger`, `finance.cashCents`; `assertStateInvariants` — `engine/state/invariants.ts:89`; livestock domain checks — `engine/state/invariants-livestock.ts:181,264-278`; unique IDs and non-negative integer sweeps in the hub. |
| Observation / alert | `get_herd_status` publishes per-herd care ages/neglect (`engine/care.ts#careStatus:232`); `buildObservation` — `engine/observe.ts:1669`. No acquisition-specific opportunity notice needed. |
| Ledger / NAV settlement | Debit `livestock`, credit `cash`, amount `purchase_price_cents_per_head * head` — `registry-livestock-sales.ts:1228-1233`, `:1245-1253`; `cashCents = accountBalanceCents(ledger,'cash')` — `:1388-1391`; NAV reads herd value via `computeNav` — `engine/scoring.ts:635` and `livestockNavValueCents` — `engine/zone-observability.ts:304`. |
| Catalog truth | `parseAnimalCatalog` validates + rejects duplicate IDs — `src/farmbench/catalog/animals.ts:16-45`; `beef_cow_calf` row — `catalog/data/animals/animals.json:40-57` (name `Beef cow-calf`, units `6-40`, 150000¢/head, housing `pasture + hay barn`). `HERD_CAPACITY_CAPS.beef_cow_calf = 40` — `registry-livestock-sales.ts:1043-1052`; mirrored `HERD_HOUSING_CAPS.beef_cow_calf = 40` — `engine/livestock-constants.ts:7-14`. |

## Findings

- **BC-01 does not originate here** but is the reason a bought herd can be liquidated as premium calves immediately (see stage 9).
- **BC-06 (Medium):** the catalog units `6-40` are only half-enforced. `buyLivestock` rejects `head <= 0` (`registry-livestock-sales.ts:1137-1139`) and enforces the 40-head ceiling (`:1156`, `:1185-1191`), but there is no `head < 6` rejection. A 1-head herd is a legal purchase. `source-verified`.
- **BC-10 (Low):** `createLivestockSystem` (`engine/livestock.ts:332`) is a TickSystem factory; the prompt's claim that it "instantiates a real herd with stable IDs" is not current reality. `source-verified`.
- **BC-14:** profitability of buying 6 head (900,000¢) and running them is **not verifiable** without the authorized probe; the published reference is a `committed-artifact` only.

## Positive / negative regression scenarios (for the acquisition loop)

- Positive: `buy_livestock {speciesId:'beef_cow_calf', head:6, housing:'confined'}` from a funded opening returns `OK`, one herd with 6 stable IDs, cash reduced by 900000¢, ledger balanced. (Not executed — proposed.)
- Negative: `head:41` → `HOUSING_CAP_EXCEEDED` with no herd/cash change; `head:5` currently **succeeds** (BC-06 negative case, should be rejected after fix).

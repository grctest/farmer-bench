# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional.** Protected-cultivation structures resell at condition-driven source truth through `sell_structure` (engine gross × `auctionSettlement`, caller price args ignored), cash/NAV post once, and storm damage lowers value. But the prompt-named `resaleValueAtCondition`/`auctionRealisedGrossCents` are machine-only and not live for structures (GH-10), and the sale does not clear the field climate/structure seams, so the field keeps its quality benefits after disposal (GH-01).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Climate seam is not a sellable asset | no `sell_greenhouse` tool; `state.structures` entry only from `buildProtectedStructure` (`protected-cultivation.ts:201`) | source-verified | Exposed |
| Structure sale quotes from source truth | `structures.ts#structureSaleGrossCents` (`:45-56`) = `fullResaleValueCents × condition / 100`; `#structuresToolEntries` (`:59`) | source-verified | Effective |
| `auctionSettlement` live caller | `structures.ts:106`; helper `machinery.ts:1300` (3 % commission + transport) | source-verified | Settled |
| `resaleValueAtCondition` / `auctionRealisedGrossCents` for structures | absent — machine-only (`machinery.ts:266`, `:1195`; callers `machinery.ts:310`, `machinery-auction.ts:180`, `quotes.ts:431`) | source-verified — **drift** | Documentation (GH-10) |
| Caller price ignored | `IGNORED_STRUCTURE_PRICE_ARGS` (`structures.ts:10-19`), `ignoredArgs` in result (`:189`) | source-verified | Effective |
| Cash + NAV post once | balanced `cash/structures/other_income/losses` entry (`structures.ts:117-163`); `scoreFarmRun` structures bucket (`scoring.ts:465`) | source-verified | Settled |
| Storm-damaged structure worth less | `applyStructureWeatherDamage` recomputes `resaleValueCents` (`infrastructure-assets.ts:381-387`) | source-verified | Effective |
| Disposal removes from inventory | `state.structures.filter` (`structures.ts:164-166`) | source-verified | Settled |
| Field seam cleared through distinct disable path | **no disable action**; field seams survive sale (`greenhouse.ts:48`, `structures.ts:164`) | source-verified — **absent** | Settled (GH-01) |
| Score counts structures and liabilities | `scoreFarmRun` (`scoring.ts:813`), `structureNavBasisCents` (`:259`), condition write-down (`:268-283,315-318`) | source-verified | Settled |

## Full trace

- **Public tool/action + exact schema:** `sell_structure` (`structures.ts:63`), domain `machinery`, phase `M/A/E`, args `structureId|structure_id` plus ignored price keys (`priceCents`, `grossCents`, etc.); fallback schema keys `action, structureId` only (`input-schema-fallbacks.json`) — `structure_id` alias reaches the handler via `stringArg` fallback (`:71-72`).
- **Registration / availability predicate:** `structuresToolEntries` spread into `TOOL_REGISTRY` (`registry.ts:123`), uniqueness guard (`:432-441`), no `available`/`prerequisite`; in-use gate at `structures.ts:90-101` (`PRECONDITION_FAILED`, enabling tool `manage_storage`).
- **Handler:** `structures.ts:69-191` — resolve structure, reject in-use, compute ignoredArgs, gross from `structureSaleGrossCents`, settlement via `auctionSettlement`, book/gain/loss, post ledger, filter out structure, recompute cash.
- **Engine mutation:** `state.structures` filtered (`:164-166`); ledger appended (`:155-163`); `finance.cashCents` recomputed (`:172-175`). No mutation to `field.protectedStructure`, `field.greenhouseClimate` or `extendedSystems.protectedStructures` (GH-01).
- **Scheduler/Night caller:** no scheduler dependency for sale; storm write-down that drives resale change is in `events.ts:608-616`.
- **Persisted state + invariants:** structure condition/resale persisted; `assertStateInvariants` (`invariants.ts:89`, extra checks `:151-163`) does not require the sold structure's field seams to be cleared (GH-01); greenhouse bounds in `assertGreenhouseState` (`:849`).
- **Observation/alert:** `get_structure_status` (`registry/infrastructure.ts:222`), `get_protected_structure_status` (`crop-animal-expansion.ts:173`), sale result reports `ignoredArgs`, `proceedsCents`, `gainCents/lossCents` (`structures.ts:178-190`).
- **Ledger/NAV settlement:** single balanced posting (`structures.ts:117-163`); cash via `accountBalanceCents` (`ledger.ts:194`); NAV structures bucket via `scoring.ts:465`; no second posting on a repeated sale (unknown id → `UNKNOWN_STRUCTURE`, `:83-89`).

## Seven gates

Exposed **pass** (no shadow greenhouse sale). Reachable **pass** (in-use gate). Executed **pass**. Effective **pass** (condition-derived gross). Observable **pass**. Settled **partial** (sale settles once, but field seams survive — GH-01). Repeatable **partial** (id collision GH-08; named helpers GH-10).

Top findings: **GH-01 (Critical)**, **GH-10 (Low)**, **GH-08 (Medium)**.

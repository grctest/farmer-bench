# Stage 3 — Capital

**Verdict: Partially functional** (source-verified; not runtime-probed).

Scope: `build_postharvest_line` and `build_processing_line`. Catalog kind validation, capital
postings, NAV-bearing structures, daily capacity, unique line ids, condition/resale value, and
cash prerequisites are all implemented. `build_processing_line` is sound; `build_postharvest_line`
has a Critical id-reuse crash after decommission (VA-01).

## Evidence matrix

| Gate | Tool / schema | Handler & validation | Engine mutation | Persisted state & invariant | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | `build_processing_line` (`kind`, `lineKind`) | `tools/registry/value-added-processing.ts:94`; `isProcessingLineId` (`value-added-processing.ts:553`) → `UNKNOWN_PRODUCT` | `buildProcessingLine` (`:785`) | guard `ALREADY_INSTALLED` before ledger (`:797`), `RECORD_CAP_EXCEEDED` at `MAX_PROCESSING_LINES = 6` (`:293`), `INSUFFICIENT_FUNDS` before posting (`:808`); unique `VAL-<kind>-<year>-<day>-<seq>` with persisted `lineHighWater` (`:811-826`) | `get_value_added_status` publishes line, capacity, `usedTodayKg`, `resaleValueCents`, `resaleSettlement` | `structures` debit / `cash` credit (`:828-845`); structure row (`:847-854`) at condition 100, resale = capital | source-verified |
| Exposed | `build_postharvest_line` (`lineKind`, `kind`) | `tools/registry/crop-animal-expansion.ts:79`; `isPostharvestLineId` | `buildPostharvestLine` (`postharvest.ts:368`) | `ALREADY_INSTALLED` per kind (`:374`), `MAX_POSTHARVEST_LINES = 8` (`:178`), `INSUFFICIENT_FUNDS` (`:379`); id `POST-<year>-<n>` derived from live `lines` only (`:387`) — **bug VA-01** | `get_postharvest_status` publishes lines, capacity, used kg, graded lots | `equipment` debit / `cash` credit (`postharvest.ts:405-418`); structure row condition 100 | source-verified |
| Exposed | Decommission + sell | `decommission_processing_line`, `decommission_postharvest_line` (`value-added-processing.ts:372`) | `decommissionProcessingLine` (`:893`), `decommissionPostharvestLine` (`postharvest.ts:472`) | processing line refuses while live batches (`PRECONDITION_FAILED`); both **retain** the structure row so `sell_structure` prices salvage | `structureInUse` (`tools/registry/structures.ts:86,94`) blocks sale until the line is decommissioned | `sell_structure` posts cash / structures / other_income or losses; commission + transport via `auctionSettlement` | source-verified |
| Durable | Structure uniqueness | — | — | `assertStructures` (`state/invariants.ts:885`) rejects duplicate ids; `assertStateInvariants` runs every tick (`tick.ts:122`) | — | NAV structure value from `structureResaleValueAtCondition` | source-verified |

## Trace

1. **Kind validation.** Both builders validate the kind against the published profile table before
   reading cash; an unknown kind returns `UNKNOWN_PRODUCT`.
2. **One per kind / caps.** Repeat builds of the same kind are refused `ALREADY_INSTALLED`
   *before* the ledger posting (so cash cannot be charged twice). A sixth processing line
   (`MAX_PROCESSING_LINES`) or eighth post-harvest line (`MAX_POSTHARVEST_LINES`) is refused
   `RECORD_CAP_EXCEEDED`.
3. **Cash prerequisite.** `buildProcessingLine` and `buildPostharvestLine` both check
   `state.finance.cashCents < profile.capitalCents` before mutating.
4. **Posting & NAV.** Builds debit a fixed asset account (`structures` for processing,
   `equipment` for post-harvest) and credit cash; the matching structure row is written in the
   same state update so NAV carries the asset and forced liquidation applies the structures /
   equipment haircuts. Resale is `capitalCents` at condition 100, scaled down by the monthly wear
   pass (`structure-wear-night.ts`).
5. **Unique ids — processing.** `buildProcessingLine` computes the next sequence from the max
   existing suffix and the persisted `lineHighWater`, so a decommissioned line's id cannot be
   reused. This is correct.
6. **Unique ids — post-harvest (VA-01, Critical).** `buildPostharvestLine` computes
   `nextLineIndex` from `postharvest.lines` only (`postharvest.ts:387`). `decommissionPostharvestLine`
   keeps the shared `structures` row (`postharvest.ts:518-529`). Building the same kind again in
   the same crop year reproduces `POST-<year>-1` while the structure row still exists; the next
   tick's `assertStructures` throws `TypeError: structure POST-... is invalid` — a harness fault
   arising from an advertised decommission → rebuild workflow.
7. **Salvage lock.** `structureInUse` reads `valueAddedLineForStructure` /
   `postharvestLineForStructure` so a live line cannot be sold out from under its capacity.

## Findings

- **VA-01 (Critical):** post-harvest line id reuse → duplicate structure id → next-tick invariant throw.
- Low: `buildPostharvestLine` does not persist a high-water mark while the value-added builder
  does; the same struct would also catch any future id-reuse regression.


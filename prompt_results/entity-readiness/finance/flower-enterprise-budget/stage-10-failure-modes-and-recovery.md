# Stage 10 — Failure modes and recovery

**Gate result:** Exposed ✓ (generic guards) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/error-model.md`, `lat.md/invariants.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Caller price cannot override settled lot price | `market-sale-paths.ts#settledLotPriceCents:123-208` | source-verified | Effective ✓ (generic) |
| `marketCrop` aliases are explicit and narrow | `engine/markets.ts#marketCrop:535-539` | source-verified | Effective ✓ (generic) |
| Lien-blocked sale returns `SALE_REQUIRES_LIEN_RELEASE` | `lender.ts#lienSaleGuard:661-669`; `core/errors.ts:52,98` | source-verified | Recoverable ✓ (generic) |
| `DUPLICATE_BATCH` / `UNKNOWN_PRODUCT` block reprocessing | `value-added-processing.ts:519-539` | source-verified | Recoverable ✓ (generic) |
| Zero quote returns zero cash | `market-sale-paths.ts:137-147` | source-verified | Effective ✓ (generic) |
| No codes for flower caller price, bushel revenue, free labour, waived cooler, cull-as-a, demand exceed, double sale or stale NAV asset | `core/errors.ts`; `input-market.ts`; `lender.ts` | source-verified | **Recoverable ✗** (FBE-10) |
| No flower lot/sale can reach any guard | `harvest.ts:538`; `schemas.ts:43` | source-verified | Reachable ✗ |

## Full trace

- **Public tool / action + schema.** `sell_spot`, `process_batch`, `manage_storage`, `get_observation`; validation at `runner/tool-validation.ts:39`, rollback at `runner/dispatcher.ts:832,1606`.
- **Registration / availability predicate.** `registry.ts:714`; no flower sale/process path.
- **Handler.** Generic guards return typed, non-destructive codes; no flower-specific variants.
- **Engine mutation.** Generic rejects leave state unchanged; no flower state to protect.
- **Scheduler / Night caller.** `tick.ts:26-43`; `runTick:80-106`.
- **Persisted state and invariants.** `state/invariants.ts:102` validates generic invariants; no flower state.
- **Observation / alert.** Generic enabling tools; no flower rejection notice.
- **Ledger / NAV settlement.** Generic guards prevent cash mint for known crops; unreachable for flowers.
- **Exact symbols.** `market-sale-paths.ts:123,137`; `markets.ts:535`; `lender.ts:661`; `core/errors.ts:52,98`; `value-added-processing.ts:519`; `dispatcher.ts:832,1606`; `state/invariants.ts:102`.

## Defects

FBE-10 (Medium): no flower-specific rejection codes; the generic guards are verified live but cannot be exercised for a flower transaction.

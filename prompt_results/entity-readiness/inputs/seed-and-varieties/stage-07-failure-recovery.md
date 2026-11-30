# Stage 7 — Failure modes and recovery (`seed-* / variety ids`)

Purchase/planting rejections are specific and non-destructive: unknown product, crop mismatch, unlicensed trait seed, missing seed chain and out-of-range population factor all fail without posting.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Unknown product / crop mismatch | order + planting validation | source-verified | present |
| Trait license / seed chain | `seedLotPlantingEligibility` (engine/varieties.ts:338): `SEED_LICENSE_REQUIRED`, `SEED_CHAIN_REQUIRED` | source-verified | present |
| Population factor bounds | 0.2..1.5 `VALIDATION_ERROR` (registry-work-order-planting.ts:1394-1402) | source-verified | present |
| Out-of-band rate | warning only, not rejection | source-verified | gap |

## Complete trace

- **Public tool/action:** `order_input`, planting work order.
- **Registration/availability:** dispatcher validates/normalizes args.
- **Handler:** checks precede any ledger or stand mutation.
- **Engine mutation:** only on success.
- **Scheduler/Night caller:** n/a for failures.
- **Persisted state/invariants:** unchanged state on rejection.
- **Observation/alert:** specific codes/enabling tools (`relicense_seed`, `order_input`).
- **Ledger/NAV:** no posting on rejection.

## Related findings

F-02 (out-of-band rate is advisory).

## Resolved / now-fixed

None newly resolved.

## Evidence class note

All claims **source-verified**; no dispatcher probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.

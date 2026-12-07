# Stage 4 — Sale guard

**Stage verdict: fully functional at the audited sale outlets; partially functional as a global lien lock.**

`lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'pay_off_lien'`, and the spot outlet resolves the persisted lot id before checking, so a forged release argument cannot pass. Non-sale consumption paths are not guarded (WR-02).

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | Guard is an engine helper; sale tools are registry entries (spot `markets-tool-sell-spot.ts`, elevator `logistics.ts:1448`, forward contracts `marketing-contracts.ts:1129`, market system `market-system.ts:1425`). |
| Reachable | Every listed outlet calls the guard before cash movement. Spot runs the lien block before pricing and posting (`markets-tool-sell-spot.ts:216-246`). |
| Executed | `lienSaleGuard` `lender.ts:815-825` → `pledgedSaleAllowed` `lender.ts:855-867`. |
| Effective | Pledged and not released → refused. Release marker `lien_release:<id>` is the only consent. Forged caller args: the guard reads only persisted applications, never input. |
| Observable | Spot returns `{crop, lotId, reason, enablingTool}` (`markets-tool-sell-spot.ts:235-244`). Elevator/markets return `enablingTool:'release_lien'` or the guard's tool. |
| Settled | Refusal returns the original state; no cash or inventory change. |
| Repeatable | Pure predicate; repeated calls stable. |

## Trace

- Public tool/action: `sell_spot` (and other sale outlets).
- Availability: standard market tool.
- Handler: spot resolves `requestedLot` to a recorded lot id, falls back to the first matching crop lot, then checks `[...new Set([resolvedLotId, crop])]` (`markets-tool-sell-spot.ts:218-232`).
- Engine mutation on success: normal sale settlement; on refusal none.
- Persisted state: reads `programsState.applications` (`pledge`/`release` markers).
- Observation/alert: refusal data names `enablingTool`.
- Ledger/NAV: no posting on refusal.

## Assessment

The guard is enforced at the audited outlets and spot checks both the lot id and the crop key, so the prompt caveat "crop-key fallback can miss a pledged lot" (WR-03) does not reproduce at the spot outlet. WR-03's remaining real part is the missing `enablingTool` on the bare `pledgedSaleAllowed` return (`lender.ts:855-867`); `lienSaleGuard` adds it (`lender.ts:824`). Internal consumption paths bypass the guard entirely (finding WR-02).

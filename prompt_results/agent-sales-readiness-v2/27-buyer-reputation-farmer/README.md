# Buyer-reputation farmer audit

**Entity:** counterparty reputation, its price/terms effect, defaults and blacklisting.
**Lens:** scores move effective price and terms; defaults blacklist buyers.
**Fixed evidence setup:** seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.**

> original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). All four findings were re-derived from current source; the enhancement pass added two defects in the blacklist appeal path.

### Enhancement pass

Re-verified against current `src/farmbench` (no runtime probe): 4 confirmed (F-27-1..F-27-4), 0 corrected, 0 invalidated, 2 new (NEW-01, NEW-02). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** reputation is real persisted state (`COUNTERPARTY`, `src/farmbench/engine/reputation.ts:18-42`, stored in `state.reputation.counterparties` via `createReputationState`, `:483-491`). `reputationPriceMultiplier` has a live sale caller: `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1321-1342`) applied by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:266-275`). `reputationTermsMultiplier` is live in `buyer-standing.ts:134`, `elevator.ts:1352`, `credit.ts:779`, `consultation.ts:535`, `lending-night.ts:86`. Standing (with `blacklisted`) is observable (`src/farmbench/engine/observe-views.ts:1229-1242`).
- **Economic gap:** "defaults blacklist buyers" is **not reachable**. `recordDefaultReputation` (`reputation.ts:266-278`) only subtracts 25/30 points; it never adds to `blacklistedBuyers`. That list is written only inside the buyer-default branch of `settleDueForwardContracts` (`marketing-contracts.ts:941`), which requires a `buyerDefaultKey` marker that no workflow writes (`:151`, read `:837`; `lat.md/marketing-channels.md:37` states this explicitly). One default moves a neutral buyer to "watch", not blacklisted.

## Documents

| File | Content |
|---|---|
| [stage-1-2-orientation-and-reputation.md](./stage-1-2-orientation-and-reputation.md) | Stages 1–2: observation, `COUNTERPARTY` state |
| [stage-3-4-price-and-terms.md](./stage-3-4-price-and-terms.md) | Stages 3–4: price and terms multipliers |
| [stage-5-6-default-and-contract.md](./stage-5-6-default-and-contract.md) | Stages 5–6: `recordDefaultReputation`, `settleDueForwardContracts` |
| [stage-7-8-blacklist-and-evidence.md](./stage-7-8-blacklist-and-evidence.md) | Stages 7–8: `buyerChannelGate`, blacklist, evidence |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, limits, queries |

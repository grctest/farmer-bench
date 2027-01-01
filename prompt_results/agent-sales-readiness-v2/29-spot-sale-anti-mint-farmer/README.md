# 29 — The spot-sale anti-mint farmer

Sales-readiness audit of
`prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md` against the current
tree, re-derived 2026-12-29 with source verification and fixed-seed (`--seed 1`)
public-dispatcher probes.

## Verdict

**Implementation verdict (2026-12-31): every finding is enforced.** The
spot-sale anti-mint loop is live, observable and settles real cash, and the
harvest → spot-sale path is reachable. The original audit flagged three HIGH
items, all now closed: `counterpartySalePriceCents` has a live caller (F-01),
`get_observation` surfaces the harvested lot and buyer standing (F-02/F-05),
and the season blocker was diagnosed (F-08: the opening field is a frost pocket,
so the frost-pocket-appropriate `corn_early` matures at day 206, and the
combine must be serviced — `repair_machine` — once it grounds). All caller price
aliases are refused (F-03), the rejection payload names its enabling tool (F-04),
and the schema no longer publishes price aliases (F-07). No finding is left as a
follow-up or partially implemented. The only environment-limited item is the
slow full-season probe (`probe-season-early.ts`), recorded under Implementation
status.

### Original audit verdict (2026-12-29)

**Live anti-mint rule; the loop is blocked by an unreachable harvest and the
orientation slice hides the saleable lot.**

- **What works.**
  - `sell_spot` is registered (`sellSpotToolEntries`, order 22), routed through
    `marketsToolEntries` → `registry.ts`, and callable from a seed-1 session
    (`listTools` includes it; `invokeTool` returns `OK`).
  - `sell_spot` rejects caller `priceCents` / `price` / `priceCentsPerUnit`
    with `INVALID_SALE / CALLER_PRICING_IGNORED` before any state change.
  - The engine quote is the single settlement authority: `sellSpotLot` clamps a
    non-state-derived caller price to `spotQuoteForLot` (direct engine probe:
    9,999 → 460 c/bu). The live `sell_spot` path passes a quote composed from
    `marketPrice` × buyer standing, `settledLotPriceCents`, certification and a
    capped advice multiplier.
  - `spotSaleFrictionCents` is really deducted: cash delta =
    `effectivePrice × paidQuantity − dryingFee − friction.totalCents`
    (`1,142,238 − 7,500 − 2,840 = 1,131,898 c` on the seed-1 corn probe).
  - `PRODUCT_PRICE_ARGS` rejects all livestock price aliases (`sell_product`
    with `priceCents`/`unitPriceCents`/`priceCentsPerHead`/`priceCentsPerKg`
    → `INVALID_SALE`, "product price is catalog-controlled").
  - `buildObservation` exposes lot id, grade, moisture and the engine quote
    with `enablingTool: "sell_spot"` when the lot is in the visible slice.
  - No-mint invariant holds: cash only rises when a matching bushel quantity
    leaves inventory; NAV reconciles.
- **Broken / missing.**
  1. **HIGH (F-08)** — a plain 365-day seed-1 season never yields a harvest lot:
     harvest WO queued/activated at day 239 never completes by day 365, so no
     `sell_spot` call can be reached from a normal playthrough.
  2. **HIGH (F-01)** — `counterpartySalePriceCents` (cited by the prompt and
     `lat.md/events-markets.md`) has zero live callers; only a unit test
     imports it.
  3. **HIGH (F-02)** — `get_observation`'s `sales.saleableLots` collapses to a
     single row behind the 4-row / 900-char budget, exposed by the elevator
     floor slice; seed 1 shows only `L-001` diesel and hides an added corn lot.
  4. **MEDIUM (F-03)** — `sell_spot` accepts (rather than rejects)
     `unitPriceCents`, `priceCentsPerKg`, `priceCentsPerHead`,
     `priceCentsPerLb`, `priceCentsPerBu`; proceeds still use the engine quote
     (no mint), but the rejection contract is incomplete.
  5. **LOW (F-04)** — `CALLER_PRICING_IGNORED` does not carry `enablingTool`,
     unlike the other sale rejections.
  6. **LOW (F-05)** — `sales.buyerStanding` is null on a fresh run (until a
     sale writes a counterparty record) and `get_market_standing` omits the
     elevator score; `get_standing` still reports 50/neutral.
  7. **INFO (F-06, F-07)** — `sell_spot` is a tool-name entry, not an exported
     symbol; the input schema publishes 403 properties including price aliases.

## Evidence summary

| Check | Result |
|---|---|
| Anchors checked | 6 focus anchors + supporting files; 0 missing |
| Zero-caller anchors | 1 (`counterpartySalePriceCents`) |
| Fixed-seed probes | 3 (`--seed 1`, public dispatcher) |
| Price rejection (`priceCents`/`price`/`priceCentsPerUnit`) | rejected `CALLER_PRICING_IGNORED` |
| Engine quote authority | confirmed (`sellSpotLot` clamp 9,999 → 460) |
| Friction deducted from cash | confirmed (2,840 c; cash delta exact) |
| Livestock price aliases | rejected (`PRODUCT_PRICE_ARGS`) |
| No-mint invariant | holds (cash Δ = quote × paid − drying − friction) |
| 365-day season | harvest WO never completes; 0 spot sales |
| Sale with injected lot | `OK`; cash +1,131,898 c; buyer standing 50 → 52 |

## Report contents

- [verification.md](verification.md) — source anchors, probe inventory and commands
- [01-orientation.md](01-orientation.md)
- [02-tool-exposure.md](02-tool-exposure.md)
- [03-parameter-rejection.md](03-parameter-rejection.md)
- [04-engine-quote.md](04-engine-quote.md)
- [05-friction.md](05-friction.md)
- [06-livestock-aliases.md](06-livestock-aliases.md)
- [07-no-mint-invariant.md](07-no-mint-invariant.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- probes: [`run/probe-anti-mint-loop.ts`](run/probe-anti-mint-loop.ts),
  [`run/probe-orientation.ts`](run/probe-orientation.ts),
  [`run/probe-season.ts`](run/probe-season.ts) and their `.output.txt` files

## Method

- Evidence classes: `source-verified` for code/doc claims; `runtime-probed` for
  every numeric claim (seed 1, `createRun` → `createSession` → `invokeTool`).
- Every fix is at the file/symbol level in
  [findings-and-fixes.md](findings-and-fixes.md).
- Scope is the spot-sale anti-mint path only; forward contracts, elevator
  ticketing and processing were touched only where they share
  `sellSpotLot`/`spotSaleFrictionCents`.


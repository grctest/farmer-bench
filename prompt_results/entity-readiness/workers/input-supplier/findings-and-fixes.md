# Findings and fixes

Re-derived from the current tree on **2026-12-30** for
`prompts/plan-prompt/workers-22-input-supplier.md`.

Method: static source verification. Evidence class **`source-verified`** throughout;
runtime was **not re-probed** (no operator authorization). Severity follows the prompt
rubric: Critical (core-loop blocker / state corruption / harness crash / money mint),
High (advertised capability dead / materially misleading / economically exploitable /
major compliance gap), Medium (partial mechanic / hidden state / material friction),
Low (localized schema/document/helper drift).

---

## NEW-01 — High — Place-then-cancel mints supplier standing

**Evidence class:** `source-verified` (source arithmetic).

**Where:** `src/farmbench/engine/input-market.ts#placeInputOrder` (standing credit at
lines 976–982 via `withSupplierSettlementStanding`), `#cancelInputOrder` (lines
453–478), and `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`
(line 27).

**What the code does**

`placeInputOrder` credits supplier standing **at placement**:
`delta = costCents >= 50_000 ? 2 : 1`. `cancelInputOrder` docks only a flat `-1` and,
for non-seed products, refunds the full prepaid amount (`feeCents = 0`). A `$500+`
non-seed order therefore nets `+1` standing per place→cancel cycle at zero cost, and
there is no per-day order cap. The original audit note flags this as still open
(historical), and the current source still does it.

**Exact fix**

Move the credit from placement to settlement:

1. Remove the `withSupplierSettlementStanding(...)` call from `placeInputOrder`
   (`input-market.ts:976-982`) and return `supplierStandingDelta: 0` there.
2. Call `withSupplierSettlementStanding` from
   `deliverDueInputOrders` (`input-market.ts:1049`) after the inventory lot is minted,
   using `order.supplierId` and `order.amountCents`, so the existing
   `input_supplier_settled:<orderId>` marker prevents a double credit on redelivery.
3. In `cancelInputOrder`, dock only when the matching `input_supplier_settled:<orderId>`
   marker is present (an undelivered order never earned standing), keeping the flat
   `-1`.

**Regression scenarios**

- Positive: place a $600 non-seed order then cancel it before the morning delivery; the
  supplier score is unchanged (no `+2`, no `-1`).
- Negative: place a $600 order and let `deliverDueInputOrders` run; the score rises by
  `+2` exactly once, and a re-run of the delivery tick does not add another `+2`.

---

## SSH-02 — High — Flat `+1` standing per order is farmable with 1-cent orders

**Evidence class:** `source-verified` (source arithmetic).

**Where:** `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`
(line 27: `const delta = costCents >= 50_000 ? 2 : 1;`), `order_input`
(`src/farmbench/tools/registry/inputs.ts:158`).

**What the code does**

Every order earns at least `+1`, regardless of value. `seed-corn` is priced at
`amount_cents: 1` per seed (`src/farmbench/catalog/data/products/seed.json`), and there
is no per-day order cap. Twenty-five 1-cent orders push the score from 50 to 75
(availability 0.90 → 0.95, price multiplier 1.00 → 0.975).

**Exact fix**

Scale the credit by settled value in `withSupplierSettlementStanding`, e.g.:

```ts
const delta = costCents < 100_000 ? 0 : costCents >= 1_000_000 ? 2 : 1;
```

Keep writing the settlement marker when `delta === 0` so the order can never be
re-credited, and dedupe per supplier per day if a small-order floor is desired.

**Regression scenarios**

- Positive: a 1-cent `seed-corn` order settles with `supplierStandingDelta: 0` and the
  supplier score is unchanged; a $10,000 fertilizer order settles with `delta: 2`.
- Negative: fifty 1-cent seed orders leave the score at 50 and the quote multiplier at
  1.0, while one $10,000 order moves both.

---

## INS-02 — Medium — Dual-key write double-counts supplier activity

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` (lines
390–419) and `#getInputSupplierReputationScore` (lines 372–381).

**What the code does**

`recordInputSupplierStanding` seeds the per-id key from the shared
`COUNTERPARTY.inputSupplier` record and then writes the same delta into **both** the
per-id key and the shared key:

```ts
const baseline = state.reputation?.counterparties[key] ??
  state.reputation?.counterparties[COUNTERPARTY.inputSupplier] ?? default;
...
return adjustReputation(
  adjustReputation(seeded, key, delta, reason, state.clock),
  COUNTERPARTY.inputSupplier, delta, reason, state.clock,
);
```

So supplier B's first order seeds its baseline from the shared key that has already
accumulated supplier A's orders. `getInputSupplierReputationScore` prefers the per-id
key, so the shared mirror is not the authority but still contaminates every new
supplier's starting score.

**Exact fix**

Make the per-id key the sole writer: drop the second `adjustReputation(...,
COUNTERPARTY.inputSupplier, ...)` call, seed the baseline from
`defaultCounterpartyReputation()` (not the shared key), and have
`getInputSupplierReputationScore` fall back to `DEFAULT_REPUTATION_SCORE` (not the
shared key) when a per-id record is absent. Leave the shared key seeded at neutral for
observation compatibility, never written.

**Regression scenarios**

- Positive: order from `coop_standard` raises only `input_supplier:coop_standard`;
  `input_supplier:feed_mill` and the shared `input_supplier` stay at 50.
- Negative: a fresh supplier's first large order yields `50 + 2 = 52`, never inheriting
  another supplier's score.

---

## INS-01 — Medium — No supplier-specific standing view or band

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (lines
65–220) and `src/farmbench/engine/observe-views.ts` (reputation slice, line 8099).

**What the code does**

The quote publishes `supplierStandingPriceMultiplier` only — no `supplierStandingScore`,
no `supplierStandingBand`, no `nextEnablingTool`. The generic `get_reputation` tool can
return the score and band, and `buildObservation.reputation` lists the seeded
`input_supplier` record (neutral), but per-id keys only appear after the first write.
`get_input_market` is the discovery surface for quoting, so the agent is forced to make
two calls and is not told how to improve standing.

**Exact fix**

Extend the `inputMarketQuote` return with `supplierStandingScore: supplierScore`,
`supplierStandingBand: reputationBand(supplierScore)`, `supplierStandingKey: supplierKey`
and `nextEnablingTool: 'order_input'` (or `'get_reputation'`). Add a
`supplierStanding` block to `get_input_market` grouped by supplier id, and a
`nextEnablingTool` to the reputation slice entry for `input_supplier:*`. Alternatively
register a dedicated `get_input_supplier_status` read tool.

**Regression scenarios**

- Positive: `get_input_market` returns `supplierStandingScore: 50` and
  `supplierStandingBand: 'neutral'` for `coop_standard` at opening, and updates after a
  settled order.
- Negative: an out-of-range stored score still reports the clamped band, never a raw
  forged value.

---

## NEG-01 — Medium — Supplier negotiation cannot be settled into an input purchase

**Evidence class:** `source-verified` (caller search).

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation` (line
394), `src/farmbench/catalog/data/negotiation/profiles.json` (`neg-supplier-standard`),
and the absence of any input-settlement handler (only `settle_negotiated_sale` exists,
line 622).

**What the code does**

`open_negotiation` accepts `counterpartyKind: 'supplier'` / `subjectKind: 'input'`, and
`counterpartyKind()` (`engine/negotiation.ts:52`) classifies `input_supplier` as
`'supplier'`. Offers can be exchanged and an agreed price reached, but no public tool
consumes a negotiated input price: `order_input` ignores `state.negotiation.sessions`,
and `settle_negotiated_sale` is output-only. The supplier negotiation route is a dead
end for purchasing.

**Exact fix**

Either (a) add a `settle_negotiated_input` tool that validates the session is
`subjectKind === 'input'` with a `supplier` counterparty, checks the agreed price sits
inside the published band, and feeds it into `placeInputOrder` while writing the
settlement receipt; or (b) remove `neg-supplier-standard` and the supplier/input branches
from `open_negotiation` until that settlement handler exists.

**Regression scenarios**

- Positive (if added): open a supplier negotiation for a product, reach
  `agreedPriceCents`, settle, and the resulting input order is priced at the agreed
  price with one ledger posting.
- Negative: a forged price outside the band is refused with a specific code and no
  order is created.

---

## INS-03 — Low — `reputationTermsMultiplier` is not applied to supplier terms

**Evidence class:** `source-verified` (caller search).

**Where:** `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` (line 109);
`src/farmbench/tools/registry/inputs.ts` COD gate (lines 383–421);
`src/farmbench/engine/input-market.ts#supplierRequiresCashOnDelivery` (line 234).

**What the code does**

Supplier quotes apply `reputationServiceFeeMultiplier` to price only. The only supplier
term gate (`supplierRequiresCashOnDelivery`) reads the persisted credit rating
(`credit_rating:*`), not the supplier's reputation, and no other supplier term (lead
time, payment window) consumes `reputationTermsMultiplier`.

**Exact fix**

Have the supplier term seam consume `reputationTermsMultiplier(score)`: either scale
the supplier delivery lead time / credit window by it, or move the COD threshold so a
low-standing supplier requires COD earlier (e.g. a documented score floor) while still
deriving the input from persisted state.

**Regression scenarios**

- Positive: a low-standing supplier requires COD at a higher credit rating than a
  high-standing one; the quote exposes the term multiplier.
- Negative: a neutral (50) supplier quotes the published baseline terms unchanged.

---

## INS-04 — Low — Low-standing `STOCK_OUT` does not name standing or an enabling tool

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/input-market.ts#placeInputOrder` (lines 695–701).

**What the code does**

When the standing-scaled fill rounds to zero, the response is
`{ code: 'STOCK_OUT', data: { productId, reason: 'supplier reports no available stock' } }`.
It does not say the supplier's standing is the driver and does not name an enabling tool
(`get_input_market` / `get_reputation` / a smaller quantity).

**Exact fix**

Include `supplierStandingScore`, `supplierStandingBand` and
`enablingTool: 'get_input_market'` in the `STOCK_OUT` payload, with `reason:
'low_supplier_standing'` when `stocked <= 0` came from the standing factor.

**Regression scenarios**

- Positive: a zero-standing supplier with a small stock returns `STOCK_OUT` naming the
  band and the enabling tool.
- Negative: a genuine stock cap still returns `STOCK_OUT` with the stock reason and no
  standing field.

---

## Notes

- Prior report contents were overwritten; this run re-derives findings from the current
  tree only.
- Historical item SSH-07 (per-supplier delta mirrored into the shared key) is the same
  defect as INS-02 and remains open.
- No runtime probes were performed from this pass.

---

## Implementation status

Implemented on 2027-01-02. Every finding below was fixed in the engine/tool layer and
covered by a regression test in `tests/unit/entity-readiness/input-supplier.test.ts`,
except where noted. The audit's source-verified evidence above is retained unchanged.

| ID | Severity | Status | Files / symbols changed |
|---|---|---|---|
| NEW-01 | High | Implemented and verified | `src/farmbench/engine/input-market.ts`: `placeInputOrder` (no placement credit, `supplierStandingDelta: 0`), `deliverDueInputOrders` (credits via `withSupplierSettlementStanding` after the lot is minted), `cancelInputOrder` (docks −1 only when `input_supplier_settled:<orderId>` exists) |
| SSH-02 | High | Implemented and verified | `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`: value-scaled delta (`<100_000c → 0`, `<1_000_000c → 1`, else `2`), marker still written on zero |
| INS-02 | Medium | Implemented and verified | `src/farmbench/engine/reputation.ts`: `recordInputSupplierStanding` writes only the per-id key; `getInputSupplierReputationScore` falls back to `DEFAULT_REPUTATION_SCORE` (not the shared key) for a fresh supplier |
| INS-01 | Medium | Implemented and verified | `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (`supplierStandingScore`, `supplierStandingBand`, `supplierStandingKey`, `supplierStandingTermsMultiplier`, `nextEnablingTool`), `src/farmbench/tools/registry/markets.ts` `get_input_market` (`supplierStanding` block), `src/farmbench/engine/observe-views.ts` reputation slice (`nextEnablingTool` for `input_supplier*`) |
| NEG-01 | Medium | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts` new `settle_negotiated_input` (`settleNegotiatedInputTool`, registered in `advancedSystemsToolEntries`), `src/farmbench/validity/tool-allowlist.json` entry, `observe-views.ts` + `observe-alerts.ts` + `observe.ts` point accepted input sessions at it |
| INS-03 | Low | Implemented and verified | `src/farmbench/engine/input-market.ts#supplierRequiresCashOnDelivery` now takes the supplier score and requires COD from B-rated farms below `SUPPLIER_COD_STANDING_FLOOR` (35); `src/farmbench/tools/registry/inputs.ts` `order_input` passes `getInputSupplierReputationScore`; quote publishes `supplierStandingTermsMultiplier` |
| INS-04 | Low | Implemented and verified | `src/farmbench/engine/input-market.ts#placeInputOrder` `STOCK_OUT` payload for a standing-driven zero fill: `reason: 'low_supplier_standing'`, `supplierStandingScore`, `supplierStandingBand`, `supplierStandingAvailabilityFactor`, `enablingTool: 'get_input_market'` |

### Regression tests

`tests/unit/entity-readiness/input-supplier.test.ts` — 13 tests, all pass:

- `NEW-01 … place-then-cancel leaves the supplier score unchanged`
- `NEW-01 … delivering a large order credits standing exactly once`
- `NEW-01 … a one-cent seed order settles with no standing change`
- `INS-02 … a fresh supplier reads neutral even after another supplier was credited`
- `INS-01 … get_input_market names score, band and the next enabling tool`
- `INS-01 … the quote standing view follows a recorded standing change`
- `INS-03 … a low-standing supplier requires COD one rating band earlier`
- `INS-03 … a low-standing feed supplier refuses a B-rated credit order`
- `INS-04 … a zero-standing supplier returns the standing band and enabling tool`
- `NEG-01 … settlement places the order at the agreed price and records the receipt`
- `NEG-01 … an out-of-band agreed price is refused before any order posts`
- `NEG-01 … a buyer session cannot settle as an input order`
- `cancelInputOrder refuses an unknown order`

Existing suites re-run green: `tests/unit/agent-readiness-v6-supplier-standing-shock-hedger-farmer.test.ts`
(9 pass), `tests/unit/engine/input-macro-stockout.test.ts` (12 pass),
`tests/unit/engine/specialty-input-depth.test.ts` (10 pass),
`tests/unit/validity/v9-tool-boundary.test.ts` + `tests/unit/tools/tool-name-surface.test.ts` (21 pass).

### Intentional behavior changes

- `supplierStandingDelta` on `order_input` is now always `0` at placement; standing moves
  at the morning delivery tick (`deliverDueInputOrders`). `cancel_input_order` no longer
  docks an undelivered order.
- `supplierRequiresCashOnDelivery` accepts a third `supplierStandingScore` argument
  (defaults to `DEFAULT_REPUTATION_SCORE`) and tightens the COD threshold for a supplier
  standing below 35.
- `getInputSupplierReputationScore` for a supplier with no per-id record now returns the
  neutral default rather than the legacy shared `input_supplier` score (the shared record
  is still seeded at 50 for observation).
- Negotiation observation now names `settle_negotiated_input` for accepted input
  sessions (`enablingTool` union widened in `observe.ts`); supplier negotiation is no
  longer a dead end.

### Observation on the audit's own arithmetic

The stage-3 text quoted availability factor `0.90` at neutral 50. The current published
formula is `0.8 + 0.4 × (score/100)`, so neutral (50) fills 100% and the low-standing
floor is 0.80 (score 0). The finding (INS-04) stands: a zero-standing supplier with a
one-unit order rounds the fill to zero and now returns the standing-named `STOCK_OUT`.

### Unrelated in-tree note

While fixing NEW-01, a one-seed `order_input` (`seed-corn`, quantity 1) returned
`VALIDATION_ERROR` because the per-acre `seedPriceBasis` path rounded a sub-acre order
total to zero. `placeInputOrder` now falls back to the listed per-seed price when the
per-acre basis would round to zero (`effectiveSeedPriceBasis`). This kept the SSH-02
regression scenario (a 1-cent seed order) working.

# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain or a
committed artifact. No fixed-seed dispatcher probe was run for this audit (operator
compute constraint); that absence is itself recorded under F-58-06.

## F-58-01 (High) — RFV testing can only lower the settled quote

**Where:** `src/farmbench/engine/forage.ts:911-913` (`baseRfv = lot.qualityPct ?? 80` +
±8 noise), `:1344` (`qualityPct` capped at 100), `:522`/`:583-594` (bale quality from
stand × base quality), versus `src/farmbench/tools/registry/markets.ts:802` (untested
defaults to `rfv = 100`) and `:816-823` (quote × clamp(rfv/100, 0.6, 1.2)).

**Live chain:** `manage_forage` test → `testForageLot` →
`advanceForageNight` resolves `rfv` → `applyForageTestResult` revalues the lot →
`sell_forage` multiplies the quote by the same factor.

**Impact:** a lab test costs 4,500c and, for any lot of quality ≤ 100, moves the factor
from 1.0 to ≤ 1.0. Testing good hay is strictly worse than not testing it.

**Fix:** publish an RFV curve centred so good hay tests above 100 (premium alfalfa ~150),
or default untested lots to the low end of the curve (80). Name the curve constant and add
a calibration band.

## F-58-02 (High) — the sales observation is pruned to `undefined`

**Where:** `src/farmbench/engine/observe-views-slices.ts:48` (`SALES_SLICE_CHAR_BUDGET = 900`),
`:51-69` (`SALES_SLICE_PRUNE_ORDER`, `saleableLots` seventh), `:85-92` (`boundSalesSlices`
deletes whole slices until the JSON fits), called from
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.

**Impact:** the agent cannot see saleable hay lots, their tested RFV, buyer terms or the
forage sale tool before selling; the first thing that fits is whatever survives the prune.

**Fix:** reserve a minimum for `saleableLots` (e.g. 300 chars for one row) in the prune
order, or split the projection per domain with per-domain budgets.

## F-58-03 (Medium) — the committed persona lens is a hay book-value proxy

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:668-707` (`saleLens`),
`:704-706` (prices **corn**, not hay), `:1514-1523` (lens 58, product `hay`);
`docs/reference/scripted-year-baseline.json:1421-1427` (`deltaCents: 55910`, seed 3,
`pass: true`).

**Impact:** the lens never tests RFV, seed or byproduct sale; it would pass even if those
paths were removed.

**Fix:** replace with a scripted scenario that cuts, bales, tests and sells hay, and sells
one straw lot, asserting per-step cash and inventory deltas.

## F-58-04 (Medium) — the straw-income once guard is unarmed

**Where:** `src/farmbench/engine/market-sale-paths.ts:249-257` (helpers with no callers),
`:642` (inline guard reading `incomePostedStamp === STRAW_INCOME_POST_KEY`); all minters
write `null` (`crop-completion-harvest.ts:582`, `crop-operations.ts:2342`,
`crop-zone-commit.ts:1200`).

**Impact:** the guard can never be true, so double-income suppression is dead by
construction; the dead helpers also mislead readers into thinking it is enforced.

**Fix:** stamp the key when straw income posts, or delete the constant, helpers and guard.

## F-58-05 (Low) — `sell_forage` silently picks the first matching lot

**Where:** `src/farmbench/tools/registry/markets.ts:732-737`.

**Impact:** with several hay lots an agent gets no ranking or listing and can sell the
wrong lot by omitting `lotId`.

**Fix:** when `lotId` is omitted, return the ranked candidate list instead of selling the
first match.

## F-58-06 (Low) — no fixed-seed season evidence for this lens

**Where:** committed artifacts above; the project's tick cost (seconds per phase) makes a
365-day replay hours long, and the operator forbade it for compute reasons.

**Impact:** every season-level claim in this report is source-verified, not
runtime-probed.

**Fix:** add a short scripted sales-mechanic scenario (like `scripted.ts`'s hay step) that
covers the RFV test resolution and one bulk byproduct sale, so the evidence is cheap.

## F-58-07 (Low) — the seed refusal names only the buy path

**Where:** `src/farmbench/engine/diversified-enterprises.ts:303-309`
(`NOT_SELLABLE`, enabling `order_input`).

**Impact:** an agent holding seed is told to buy more, not to plant it.

**Fix:** name the planting work order as the use path in the refusal data.

## Passes worth recording

- `FORAGE_STORAGE`/capacity is live and enforced (stage 2).
- `sell_forage` rejects caller price marks and settles the engine quote (stage 4).
- Seed has no sale path by design, and the 10% deposit is a cost, not a phantom
  receivable (stages 5, 7).
- Digestate is correctly unsellable and routed to `apply_digestate` (stage 6).

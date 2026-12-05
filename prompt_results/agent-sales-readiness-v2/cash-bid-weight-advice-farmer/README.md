# Cash-bid-weight-advice farmer — FarmBench sales-readiness audit (03)

Lens (prompt §1–2): noisy cash bids and sell/wait weight-class advice are
read-only signals the agent must interpret into a real sale.

## Evidence rule

Runtime **not re-probed** (operator override). Labels: `[source-verified]`
(file/symbol + live-caller chain), `[committed-artifact]`, `[historical]`.
Docs read: `README.md`, `lat.md/events-markets.md` (:53-55 advisory reads),
`lat.md/tool-catalog.md`, `lat.md/cli-and-operations.md`,
`lat.md/marketing-channels.md`.

## Verdict (tech and econ separate)

- **Technical: PARTIAL.** The routes exist and are registered
  (`manage_markets action=bid|weight`, `tools/registry/market-rhythm.ts:55-96`),
  and the prompt's suspect seam is **half-refuted**: `place_limit_order` intent
  *does* have a live Night executor — `settleLimitOrdersNight` is called in the
  market system's night branch (`engine/market-system.ts:435,1524-1688`) and
  settles through `sellSpotLot` to cash with buyer-standing recording. But the
  executor fills at the **raw ungraded close** (parity HIGH, F-01), and neither
  signal is bound to a lot/herd or settleable as-is (F-02/F-03).
- **Economic: FAIL for the signal thesis.** `cashBidCents` refuses nothing and
  settles nothing: it is a ±2% noisy re-quote of `pricesCents` that no outlet
  accepts. `weightClassAdvice` never returns its own `'finish'` value, takes a
  caller-typed `weightKg` instead of a herd's persisted weight, and no livestock
  sale gate reads `WEIGHT_CLASSES`. An agent profits only by ignoring both
  signals and using `get_spot_quote` + `sell_spot` (or the parity-broken limit
  executor) — i.e. the advisory layer is decorative at decision time. Lat is
  honest about this ("advisory reads, not settlement authorities",
  `lat.md/events-markets.md:55`) `[historical]`; the prompt's tech-tree claim
  for this lens nevertheless fails.

Committed artifact: the `limit_order_fill` mechanic scenario is **non-core**
with zero cash flow (places a 50,000c order that never crosses;
`docs/reference/scripted-year-baseline.json:76-93`, fixture at
`src/farmbench/runner/scripted.ts:1114-1122`) `[committed-artifact]` — placement
is evidenced, filling is not, in the committed baseline.

## Stage index (prompt §3)

| # | Stage | Doc | Tech | Econ |
|---|-------|-----|------|------|
| 1 | Orientation | `01-orientation.md` | Pass (signals visible) | Not lot-bound |
| 2 | Bid generation | `02-bid-generation.md` | Pass (seeded, tied to close) | Not settleable |
| 3 | Weight-class advice | `03-weight-class-advice.md` | Partial (`finish` unreachable) | Not herd-bound |
| 4 | Signal interpretation | `04-signal-interpretation.md` | Fail (no lot/herd join) | Fail |
| 5 | Manage-markets route | `05-manage-markets-route.md` | Pass (real reads, no mutation) | — |
| 6 | Intent versus settlement | `06-intent-versus-settlement.md` | Pass (executor live) | Fill parity HIGH |
| 7 | Caller-price rejection | `07-caller-price-rejection.md` | Pass/threshold semantics | — |
| 8 | Settlement and evidence | `08-settlement-and-evidence.md` | Pass via outlets | Signal layer cosmetic |

Findings: `findings-and-fixes.md` (F-01 limit parity HIGH, F-02 signals not
lot/herd-bound HIGH, F-03 `finish` unreachable MED, F-04 bid ignores
grade/unit/standing MED, F-05 seed fallback LOW).

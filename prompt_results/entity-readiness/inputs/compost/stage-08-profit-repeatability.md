# Stage 8 — Profit, invariants and repeatability (`compost`)

Result: **partially functional**; economics **not verifiable** in a source-only audit. Evidence class:
**source-verified** (mechanics/invariants); economics **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | Purchase/application/status tools all registered and provider-visible (F-02 aside). |
| Reachable | pass | Standard opening + 365-day horizon; no hidden prerequisite. |
| Executed | pass (static) | Ledger, delivery, application and effects all have live callers. |
| Effective | pass (static) | Yield/quality/soil N changes are source-live. |
| Observable | pass (mechanics) | Status/alerts disclose effects. |
| Settled/durable | pass | Ledger once; records survive tick/year; invariants asserted. |
| Repeatable/economical | **not verifiable** | No fixed-seed 365-day compost run executed; no compost-vs-control lens. |

## Complete trace

- **Public tool/action + schema:** `order_input` (stage 2), `apply_soil_amendment` (stage 3),
  `get_amendment_status` (stage 6).
- **Registration / availability:** all in `TOOL_REGISTRY`; phase `M/A/E` (status `*`); no enabling tool.
- **Handler / engine / scheduler / Night:** per stages 2–7. Purchase posts `prepaid_expenses/cash` once;
  morning `deliverDueInputOrders` mints the `acre` lot; application posts `fertilizer/cash(or inventory)`
  once; agronomy consumes uptake/water/N per tick; finance Night settles unrelated obligations normally.
- **Persisted state / invariants:** `state/invariants.ts#assertStateInvariants` covers cash, ledger
  balance, inventory, scheduled deliveries and amendment records (`state/invariants-extra.ts` cap/id/day
  checks; `state/invariants-foundation.ts` `durationDays`). Records carry `durationDays` and
  `untilYearIndex`, so a day-300 compost still contributes to day 365 and into the next year.
- **Observation/alert:** expiry/over-apply alerts; status factors.
- **Ledger/NAV settlement:** cost lands in the `fertilizer` expense/cash once; effect lands in crop
  value (`scoring.ts#growingCropValueCents` / harvest lots) and persisted soil N
  (`scoring.ts#environmentalQualityBreakdown`). `scoreFarmRun` returns both holding and forced bases; the
  amendment adds no phantom NAV bucket and no caller-supplied valuation.
- **Exact symbols:** `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`,
  `engine/scoring.ts#scoreFarmRun/#environmentalQualityBreakdown`,
  `engine/state/invariants.ts#assertStateInvariants`, `engine/systems.ts#createAgronomySystem/#createMarketSystem`.

## Reconciliation attempt (source arithmetic only)

A single 365-day compost acre costs 4,200¢ at purchase (`order_input`) **and** 4,200¢ again at
`applySoilAmendment` if the agent buys inventory and then applies from cash rather than consuming the lot —
the tool path chooses inventory when a positive-value `acre` lot exists, otherwise cash. Source arithmetic
therefore shows two possible purchase-postings, but only **one** per applied acre in a normal
order-then-apply loop (inventory credit offsets the lot value). No double-debit or mint found.

The benefit side (×1.04 quality on a stressed stand, +0.08 water channel, 18 kg/ha N amortized over 365
days) is source-live, but its **monetary delta is not computable without executing the seed-1 loop**:
it depends on weather, stage, baseline soil N and whether quality is already capped at 1. Consequently:

- **Technical support:** supported (source-live), with F-01/F-02/F-04 caveats.
- **Economic viability:** **not established**. The V6 persona-lens registry
  (`runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES`) has no compost arm, and the committed
  reference-year counterfactuals are dated artifacts on seed 3, not this entity. A source-only audit must
  not claim entity profitability. Fix F-07 proposes a compost-vs-control lens.

A second cycle is mechanically supported: `#isActiveAmendment`/`#amendmentDurationDays` keep a new
application's window intact across the year boundary, and `#amendmentAlerts` reports expiry. Guard paths
fail safely except where F-01/F-04 apply. A fixed-seed 365-day run reaching terminal state was **not
re-probed** (no authorization), so no harness-fault-free claim is made.

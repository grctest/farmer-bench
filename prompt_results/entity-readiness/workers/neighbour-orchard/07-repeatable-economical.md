# Gate 7 — Repeatable and economical (profit & second season)

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

**Stakeholder stage 8** (Profit, invariants and repeatability) is covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Trade/complaint cycle repeats | `trade_with_neighbour` can be called again with a fresh quantity/lot and re-reads updated standing (~891, ~924); `file_complaint`/`respond_to_complaint` replay guards key by neighbour/kind/day/source and allow new events on later days (`complaintRecordId`, registry ~1648–1664); `mirrorNeighbourStanding` persists each step | source-verified |
| Standing persists across tick/year boundary | `state.neighbours[].standing` and `state.reputation.counterparties['neighbour:neighbour-orchard']` are part of `FarmState`, validated by `assertCommunity`/`assertReputation` each tick (`tick.ts#116–118`); no year-boundary reset of neighbour standing exists in source | source-verified |
| Price/term effect is bounded and symmetric | `communityStandingMultiplier` 0.95–1.05 and `communityTermsMultiplier` 1±(standing−50)/1000 (`community.ts#144–155`); neutral 50 is exactly 1.0. A standing move changes realized price but cannot mint unbounded value through trade | source-verified |
| NAV effect is bounded | `scoring.ts#STANDING_CENTS_PER_POINT = 400`, neutral 50 (~412–414, ~629–653); a complaint debit of 12 on the orchard is about −4,800 cents in the holding mark, with donated points neutralized | source-verified (committed-artifact constants) |
| Equipment cycle is repeatable but degenerate — FAIL | `share_equipment` lend + `return_equipment` can be cycled same-day with unique loan ids (~1246) and only duplicate-*open* loan rejection (`invariants-community.ts#174–187`), minting `feeCents` cash and +5 standing each cycle. **`NO-M1`**; borrow pays with no machine (**`NO-M2`**) | source-verified |
| Guard paths fail safely for most tools | Cash/inventory/kind/quantity/authority checks return specific codes with no state change (registry ~280–338, ~934–1017, ~1303–1350, ~1839–1848); `get_drift_risk` hard hold when risk > 0.25 (`field-work.ts#403–416`) | source-verified |
| A fixed-seed 365-day run reaching terminal state | Not re-probed (no dispatcher probe authorized). Source shows the phase clock and terminal settlement path (`tick.ts#runTick`, `season/attempt.ts#terminalSettlementPosting`), but this audit does not claim an observed completed run | not re-probed |
| Reference-year profitability is not entity profitability | `lat.md/scoring.md` states committed reference attempts on seed 3 are `profitable:false` and the floor is 1 cent; source-only arithmetic cannot establish `neighbour-orchard` profitability | committed-artifact |

## Complete trace

- **Public tool/action and schema:** repeatable community mutations (trade, complaint/respond, equipment share/return) and observation/status reads, as in gates 1–5.
- **Registration/availability predicate:** unchanged across seasons — community entries are phase/domain gated only, not year gated.
- **Handler:** `registry/community.ts` handlers cited above; second-season reads resolve the same canonical ids.
- **Engine mutation:** standing/reputation are not reset by a new crop year; `createReputationState` is only called at opening (`scenario.ts#811`), and no night step clears `neighbour:neighbour-orchard`.
- **Scheduler/Night caller:** `communityComplaintsNight` continues across years using `clock.yearIndex` in complaint ids and standing stamps (`community.ts#lastInteractionYearIndex`, ~567–568).
- **Persisted state and invariants:** `state.neighbours`, `state.reputation`, `state.ledger`, `state.extendedSystems`; validated by the invariant hub every tick.
- **Observation/alert:** second-season `get_community`/`get_reputation` show carried standing, band, complaint counts and donation history.
- **Ledger/NAV settlement:** standing in both NAV bases at terminal scoring; forced-liquidation posting only on that basis.
- **Exact source symbols:** as cited; **source-verified** except terminal-run claim = **not re-probed**.

## Assessment

**Partial; economic viability not verifiable.** Technically, the trade and complaint loops are repeatable and standing carries across the year boundary with invariant protection, and most guard paths fail safely. `NO-M1` makes the equipment loop technically repeatable but economically degenerate (unbounded cash and standing mint), and `NO-M2` means borrowing yields no capacity for the fee. The bounded price/NAV effects are real, but source-only evidence plus generic reference profitability cannot establish that interacting with `neighbour-orchard` is profitable on any seed, and no dispatcher probe was authorized. See [findings-and-fixes.md](findings-and-fixes.md).

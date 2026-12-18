# Stage 7 — Profit and repeatability

**Stage verdict: technically repeatable; economic viability not verifiable from source alone.** A second sale cycle can be executed through the same handlers, guard paths fail safely, and a 365-day run can reach terminal state — but no fixed-seed dispatcher probe was authorized, so persona profitability is **not** established. All claims below are **source-verified** mechanics; runtime success is explicitly **not** claimed.

## Evidence matrix

| Question | Source evidence | Evidence class |
| --- | --- | --- |
| Can a second sale cycle run? | Head removal via `removeHeadAndValue`; `get_herd_status` re-reads remaining head; `sellLivestock` on a partial head set (`registry-livestock.ts#sellLivestock`); `process_livestock` on remaining head | source-verified |
| Guard paths fail safely? | `NO_DELIVERY_SLOT`, `AUCTION_UNSOLD`, `WITHDRAWAL_*`, `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CERTIFICATE_REQUIRED`, `DEADSTOCK_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR` all return before `removeHeadAndValue`/ledger (except PA-05 fine loss) | source-verified |
| Can the run reach terminal state? | `end_phase`/`end_day` dispatcher-owned clock (`registry/clock.ts#clockToolEntries`; `dispatcher.ts#invokeToolCore` clamps sleeps to the horizon); Night systems run; `scoreFarmRun` computes terminal NAV on both bases | source-verified |
| Does wrong routing change net cash? | Ring `netCents` vs. processor `settledPayoutCents` apply different fee/grade/dressing bases; `cull_livestock` uses `defaultCullPriceCentsPerHead`; `process_livestock` creates inventory requiring a later `sell_product` | source-verified |
| Persona profitability | No runtime run; no committed persona scorecard re-derived in this audit | **not verifiable** |

## Technical support (source-verified)

1. **Second cycle.** Every outlet removes only the requested integer head; if herd head remains, the herd is retained with an appended movement, so a later call can sell/process again (`markets.ts` lines 1871-1889; `depth.ts` lines 440-458, 799-816). Repeat sellers earn a lower ring commission (`auctionFeeSchedule` repeat-seller flag, depth lines 388-395).
2. **Capacity reuse.** Night settlement removes due processor items; capacity bookings remain on `processorDeliveryUsage`/`processorSlotLedger`, so a fresh booking recomputes from persisted truth (`processorCapacityForState` lines 144-165).
3. **Terminal state.** The four-phase clock advances through dispatcher-owned transitions; all Night systems (markets, finance, livestock) run on `completedClock`; `scoring.ts#scoreFarmRun` returns both holding and forced-liquidation marks and `FarmOutcome` enumerates terminal states.
4. **Invariants survive the year boundary.** `settleDueProcessing` uses absolute ordinals so cross-year pickups pay; `assertStateInvariants` checks scheduled ids, quantities, ledger balance and livestock seams at every state check.

## Economic result (not verifiable)

- Source arithmetic establishes that the outlets are **economically distinct** (layer `spent-hens` per head; graded carcass at 62/74/72% dressing; ring 200 bps commission + 150 cents/head yardage + 2.5% shrink with a 0.85 reserve; cull at state-derived cull curve; processor 5% late-sale haircut and standing multiplier), so the persona's comparison is meaningful — but it cannot show that any of them nets a profit over a full season.
- Generic reference profitability in `lat.md/validity-evidence.md` and any committed seed set are **committed-artifact** evidence, not proof for this cull-and-meat persona. No fixed-seed public-dispatcher probe was run (operator restriction), so no seed, no scorecard and no NAV delta are reported here.
- Wrong routing is observably adverse in source: a layer sent through a meat-grade path would settle at the state-derived cull quote rather than `spent-hens`; a missed pickup leaves the receivable in `state.scheduled` and `deferredSaleClawbackCents` discounts it in scoring (`scoring.ts` line 13).

## Remaining risks that affect repeatability

- PA-02 future-day overbooking: two same-day processor pickups can both be accepted because neither handler reserves the future day.
- PA-03 unbounded `pickupDay`: a far-future item persists with `dueDay > 365`, and its weather-risk preview is computed with that out-of-range day.
- PA-04 id reuse: a settled item can free an index reused by a later item, risking a silently dropped receivable.
- PA-05 fine loss: an evasion consequence can be voided by an unsold/downstream rejection.

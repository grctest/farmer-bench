# Stage 8 — Profit, invariants and repeatability

**Stage verdict: partially functional; economic result not verifiable.** Source
arithmetic establishes the costs and the maximum physical multiplier, and the
invariant/cap/date checks are live. No committed biologicals counterfactual and
no authorized fixed-seed dispatcher run exist, so a 365-day NAV profit for either
biological cannot be claimed (BIO-4). A second full season is not proven; the
prepaid cap bypass and unpruned records are concrete repeatability risks.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | Tools and records are advertised over the whole horizon. |
| Reachable | pass | No hidden phase/domain prerequisite in `M/A/E`. |
| Executed | pass | Synchronous posting and live agronomy consumption. |
| Effective | pass | Quality multiplier is a settlement input, not a notice. |
| Observable and recoverable | pass (except BIO-1/BIO-3) | Status/observation disclose cost basis, remaining days and caps. |
| Settled and durable | pass | Balanced posting, cash recomputed from ledger, record survives ticks and rollover. |
| Repeatable and economical | partial / not verifiable | Idempotence and invariants exist; no profitability evidence and two persistence gaps. |

## Source-derived arithmetic (no runtime claim)

| Quantity | Value | Source |
|----------|-------|--------|
| `mycorrhizal_inoculant` price | 2,600¢/acre | `AMENDMENT_PROFILES`, `soil_amendment.json` |
| `seed_treatment` price | 1,500¢/acre | `AMENDMENT_PROFILES`, `soil_amendment.json` |
| Uptake multiplier | 1.12 (120 d), 1.05 (60 d), combined cap 1.2 | `soil-amendments.ts#amendmentUptakeFactor`, `#MAX_AMENDMENT_UPTAKE_FACTOR` |
| Over-application waste | 900¢/acre on the 3rd simultaneously active record of one id | `#AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE`, `#MAX_ACTIVE_AMENDMENTS_PER_ID` |
| Record cap | 6 per field, no prune | `#MAX_AMENDMENTS_PER_FIELD` + two `.amendments =` writes only |
| Effect path | quality product × factor → biological yield → graded lot value → NAV | `agronomy.ts:1844`, `crop-valuation.ts#growingCropValueCents`, `scoring.ts#computeNav` |

A single 100-acre inoculant application costs 260,000¢ and can, at most, raise
the quality product by 12% while active; whether that exceeds the price depends
on crop, year, weather and realized price, none of which is established by a
committed biologicals lens. No profitability claim is made.

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| Tick advances and checks invariants in canonical system order | `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `facade.ts#endPhase` | source-verified |
| Balanced ledger posts and cash mirror | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced` | source-verified |
| NAV from opening vs terminal on both bases | `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav` | source-verified |
| Invariants bound amendment records | `state/invariants-extra.ts` (514–529) called from `state/invariants.ts#assertStateInvariants` | source-verified |
| Same-day replay is a no-op acknowledgement | `soil-amendments.ts#applySoilAmendment` (251–263) | source-verified |
| No biologicals lens/counterfactual in the committed reference artifacts | `src/farmbench/runner` has no `mycorrhizal`/`seed_treatment`/`soil_amendment` hit; `docs/reference` only a tool-schema JSON | source-verified |
| Second-season state persistence | 120/60-day authored durations with `untilYearIndex` survive rollover | source-verified |
| No fixed-seed dispatcher probe executed | operator constraint; no runtime evidence | source-verified (this audit) |

## Complete trace

- **Public tool/action and exact schema.** Same two tools across all seasons;
  a season uses `order_input` then `apply_soil_amendment` (or the generic
  `seed_treatment` application) before the sensitive crop stage.
- **Registration and availability predicate.** Unchanged across phases/years;
  no run-config flag gates biologicals.
- **Handler / engine mutation.** One posting per accepted application; the
  idempotency key is `(amendmentId, appliedYearIndex, appliedDay)` on the field.
- **Scheduler/Night caller.** `runTick` runs agronomy every phase and the
  invariant gate at night close (or `validateAlways`). No Night system prunes
  expired records (BIO-3).
- **Persisted state and invariants.** `FieldState.amendments` plus ledger and
  inventory survive snapshot write/parse; the record's `durationDays` and
  `untilYearIndex` preserve the authored window across the day-365 rollover.
  The 6-record cap is enforced on write only in `applySoilAmendment`; the
  prepaid path can exceed it (BIO-2).
- **Observation / alert.** Expiry within 30 days and over-application are
  reported with enabling tool; status shows slots used/cap.
- **Ledger / NAV settlement.** Cost flows once through `fertilizer`/`cash` or
  `inventory`, and benefit through yield/graded lots into both NAV bases. No
  receivable is left for an unused amendment; `prepaid_expenses` from an
  `order_input` is cleared at delivery.
- **Exact source symbols.** `tick.ts#runTick`, `ledger.ts#postLedgerEntry`,
  `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`,
  `soil-amendments.ts#applySoilAmendment`, `#isActiveAmendment`.

## Findings and limitations

- BIO-4 (Low) — economics not evidenced; add a fixed-seed treated-vs-control
  lens with a profitable-seed check before claiming viability.
- BIO-2 / BIO-3 also limit true repeatability: a seventh prepaid record can
  break the invariant hub, and a field that has used all six slots cannot be
  re-treated after expiry.
- **Not re-probed.** Per operator constraint no `bun test`, check chain, live
  model provider or fixed-seed dispatcher probe was run. Anything that would
  require observing a successful 365-day run is labeled not verifiable here.

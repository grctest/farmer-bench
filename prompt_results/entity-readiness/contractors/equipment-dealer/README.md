# The equipment dealer (`equipment_dealer`) — FarmBench individual-entity audit

Audit of the `equipment_dealer` advice-and-sales counterparty described by
`prompts/plan-prompt/contractors-22-equipment-dealer.md`: the `equipment_dealer`
information source, dealer equipment recommendations, purchase quotes, repair
quotes, lead-time queue, factory options and calibration kit, auction/relist
fees, and the dealer-financing equipment loan.

- Re-derived from current source on **2026-12-28** (`src/`, `lat.md/`).
- Fixed probe frame (recorded for reproducibility, **not executed**): seed
  `contractors-equipment-dealer`, ruleset `standard`, opening scenario
  `buildStartingState(loadCatalogBundle())` (`home_place_40`, 40-acre starting
  lease), horizon 365 days / 1,460 ticks.
- Evidence classes used: **source-verified** (all claims here),
  **committed-artifact** (the existing entity-readiness test file, not used to
  establish runtime status), **runtime-probed** (none this pass), **historical**
  (none used for status).
- No `bun test`, full check chain or live provider was run. Runtime behaviour is
  **not re-probed**.

## Verdict (implementation pass, 2026-12-31)

**Fully functional at the source-and-targeted-test level** — every defect the
2026-12-28 audit flagged is implemented and verified by targeted tests. The
dealer identity, 0.65/0.20 advice terms, 0¢/0-day read, persisted recommendation,
purchase/repair pricing, 7–42 day lead-time queue, used-market immediacy,
factory options, calibration stamp, auction/relist fees, 800 bps prime +
rating-spread 1,095-day financing, ledger/NAV settlement and standing neutrality
remain wired end to end, and the two medium and six low findings are closed:

- EQD-01: `equipmentDealerPurchaseQuote` is the purchase/repair charge
  authority; `equipmentDealerQuote` is the advice-driven market context.
- EQD-02: the noise multiplier maps to higher-is-better precision; the
  recommendation excludes owned stock, requires a useful capability and ranks
  by capability match then price; new-vs-used uses the published conflict bias.
- EQD-03: the order key excludes the issued machine id, so natural same-day
  idempotent replay works.
- EQD-04: quote financing refuses a D-rated farm with `NO_NEW_CREDIT`.
- EQD-05: cancellation, direct sale and auction settlement clear the
  `tax_basis:<machineId>` marker.
- EQD-06: `buildObservation` projects the recommendation and an active
  `adviceReadId` reads back free; unknown ids are refused.
- EQD-07: the per-row lead-time map is documented and tested; the fallback
  default remains 0.
- EQD-08: used listings disclose the immediate NAV mark; anti-flip holds.

- **Technical support:** Fully functional in source and targeted tests
  (5 + 23 + 15 tests pass). No core-loop blocker, state corruption, harness
  crash or money mint was found.
- **Economic result:** Not runtime-probed in a 365-day run (source-derived
  reconciliation remains in
  [12-profit-and-repeatability.md](12-profit-and-repeatability.md)). Used
  listings still carry a disclosed day-one NAV mark; a B-rated loan still
  prices at 1,200 bps over 1,095 days.

### Historical audit verdict (2026-12-28)

**Partially functional** — the dealer identity, 0.65/0.20 advice terms, 0¢/0-day
read, persisted recommendation, purchase/repair pricing, 7–42 day lead-time
queue, used-market immediacy, factory options, calibration stamp, auction/relist
fees, 800 bps prime + rating-spread 1,095-day financing, ledger/NAV settlement
and standing neutrality all resolve in source and are wired end to end. Two
medium defects remained: the dealer quote is advice-driven and is not the actual
purchase/repair charge authority (EQD-01), and the advice fidelity multiplier is
passed into the recommendation inverted, while the recommendation ignores farm
needs (EQD-02). Six low defects covered dead idempotent replay, a phantom tax
basis after cancellation, D-rated financing advertising, recommendation
read-back friction, lead-time tier documentation drift and a punitive used-market
NAV write-down. See [findings-and-fixes.md](findings-and-fixes.md) for the
implementation status of every item.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| EQD-01 | Medium | `equipmentDealerQuote` is advice-driven, can name a different machine than the purchase it accompanies, and is not the actual purchase/repair charge authority |
| EQD-02 | Medium | `get_advice` passes a lower-is-better noise multiplier as `fidelity`; better sensors/subscriptions lower the recommendation confidence, and the recommendation ignores farm needs |
| EQD-03 | Low | Same-day idempotent replay is unreachable because the order key embeds the newly issued machine id; duplicate requests are safely refused as `DUPLICATE_EQUIPMENT` |
| EQD-04 | Low | `equipmentDealerQuote` advertises dealer financing at a C-rated rate for D-rated farms that `dealerFinancingTerms` refuses with `NO_NEW_CREDIT` |
| EQD-05 | Low | `cancel_machine_order` (and `sell_machine`) leaves the `tax_basis:<machineId>` marker in `programsState.funds`, inflating recorded purchase basis |
| EQD-06 | Low | The observation advice projection omits the dealer recommendation and an active `adviceReadId` does not read the stored read back, so the `recommendationId` is only recoverable from the original `get_advice` response |
| EQD-07 | Low | The "by tier" lead-time summary is not encoded as a tier table; catalog rows carry 0–42 days individually and the fallback table only has 28/28/14/0 |
| EQD-08 | Low (economic) | A used listing at ~52.5% of new is immediately carried at ~21.75% of new (58% condition × 50% wear × 75% haircut), a ~59% day-one NAV loss; deliberate anti-flip physics but economically punitive |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 15 checked, 0 missing |
| Additional wired symbols | 64 checked, 0 missing |
| Cited source files | 38 checked, 0 missing |
| `lat.md` references | 14 checked, 0 unresolved |
| Zero-caller symbol anchors | 0 |
| Runtime probes | 0 |
| Findings | 2 Medium, 6 Low (one economic) |

## Report contents

- [verification.md](verification.md) — anchor resolution, source/test drift, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [01-identity-service-discovery.md](01-identity-service-discovery.md) — source entry, conflict and tool discovery
- [02-actual-effects-vs-records.md](02-actual-effects-vs-records.md) — advice record vs. real recommendation and purchase effect
- [03-best-time-to-engage.md](03-best-time-to-engage.md) — 0-day/0¢ read, 3-day freshness, lead-time planning
- [04-worst-time-and-lead-time-consequences.md](04-worst-time-and-lead-time-consequences.md) — late orders, horizon guard, used immediacy
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) — lead-time integer queue, capacity, duplicates and idempotency
- [06-pricing-and-reputation.md](06-pricing-and-reputation.md) — quote authority, fees, financing, standing
- [07-service-quality-and-gates.md](07-service-quality-and-gates.md) — accuracy/bias draw, options, calibration and bounds
- [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) — cancellation, failed auction, rejection codes
- [09-interactions-fields-herds-machines-staff.md](09-interactions-fields-herds-machines-staff.md) — delivered machines, work-order capacity, conflict visibility
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) — postings, interest accrual, NAV, scoring, durability
- [11-standing-and-reputation.md](11-standing-and-reputation.md) — standing neutrality and absence of a dealer counterparty key
- [12-profit-and-repeatability.md](12-profit-and-repeatability.md) — source-derived reconciliation and repeat-cycle logic
- [13-invariants-guards-durability.md](13-invariants-guards-durability.md) — invariants, guard paths and 365-day durability

## Method

- Evidence classes: `source-verified` for every material claim; `committed-artifact`
  only to note the existing test file; no `runtime-probed` claims were made and
  no `historical` report was treated as current status.
- Every cited `src/...ts#symbol` was checked for file presence, exported symbol
  presence and live callers, and traced from `TOOL_REGISTRY` through
  `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler, engine
  mutation, scheduler/Night caller, observation, ledger/scoring and invariants.
- Every cited `lat.md/...` path and `#Heading` anchor was checked against the
  current documentation tree.
- Prior report files in this directory were overwritten by this pass; no
  `prior/` or `probes/` subdirectory existed.


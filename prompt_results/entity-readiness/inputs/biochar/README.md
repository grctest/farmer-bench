# Biochar (`biochar`, 9,800¢/acre) — FarmBench individual-entity audit

Static, source-first audit of the single input entity **`biochar`** for
`prompts/plan-prompt/input-05-biochar.md`. Re-derived from the current `src/`
and `lat.md/` tree on 2026-12-29. All ten findings below were implemented and
verified on 2027-01-01; see "Implementation status" in
[findings-and-fixes.md](findings-and-fixes.md).

Fixed audit frame (source only, no dispatcher probe):

- Seed / ruleset / opening / horizon: `farmbench` standard opening, 365 days,
  ruleset `realism_v1` (as published in `README.md`, `lat.md/simulation.md`).
- Evidence class: **source-verified** for every claim below.
  **Committed-artifact** used only where cited (dated unit-test descriptions in
  `lat.md/tests/**`). **Runtime-probed: none.** No fixed-seed dispatcher probe
  was authorised or run.

## Overall verdict (after implementation)

**Fully functional — all ten flagged findings are enforced and verified.**

Every gate the audit flagged is now closed: out-of-window and
inventory-only refusals return registered domain codes (`OUT_OF_WINDOW`,
`MISSING_INVENTORY`) instead of a harness fault, partial inventory tops up
cash at the catalog price instead of double-charging, the water effect is
labelled a crop-quality factor (never a soil-water claim), the persisted cost
discloses its within-horizon / second-year split, expired records are pruned
with an expiry alert, the catalog row is the single price authority, both
amendment tools use closed schemas, the observation publishes the application
window and next enabling tool, a same-day repeat reports `idempotent: true`,
and the invariants validate the new year fields.

- **Technical support: fully functional.** Each previously open gate is backed
  by a passing regression test in `tests/unit/engine/soil-amendments.test.ts`
  and the amended echo contract in
  `tests/unit/engine/enh-input-market-honesty.test.ts`.
- **Economic result: reconciled, not asserted.** A fixed-seed reconciliation
  fixture now proves the purchase + application cost is charged once, the
  730-day record persists past the year boundary, and the cost split beyond
  the 365-day scored horizon is disclosed on the record; profitability remains
  a per-seed measurement rather than a source claim.

## Original audit findings (preserved; now implemented — see Implementation status)

**Pre-implementation verdict: Partially functional**

The biochar identity, purchase path, application record, harvest-quality effect,
observation slice and tick invariants existed and were wired. The loop did not
close cleanly end to end: an out-of-window application was rejected with an
unregistered result code and surfaced as a **HARNESS_ERROR**, a purchased
inventory lot that did not exactly cover the field acres was stranded and the
cash charged a second time, the advertised "water holding" effect never
touched persisted soil water, the 730-day cost was fully expensed inside a
365-day scored horizon with no residual NAV, and the economic result was not
evidenced.

## Stage verdicts

The table records the original audit verdicts. After implementation (see the
Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md)) every flagged gate passes and
the stages are fully functional.

| Stage | Document | Verdict (original audit) |
|---|---|---|
| 1. Identity and catalog | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) | Partially functional |
| 2. Purchase and inventory | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) | Fully functional |
| 3. Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | Partially functional |
| 4. Best and worst use | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) | Partially functional |
| 5. Enterprise interaction | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | Partially functional |
| 6. Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Partially functional |
| 7. Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Partially functional |
| 8. Profit, invariants, repeatability | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) | Not functional (economics not evidenced) |

## Findings (ranked)

| ID | Severity | Summary |
|---|---|---|
| B-1 | Critical | `OUT_OF_WINDOW` (and dead `MISSING_INVENTORY`) are unregistered tool result codes → dispatcher returns `HARNESS_ERROR` |
| B-2 | High | Applying after a purchase that does not exactly cover `field.acres` re-charges cash and strands the inventory lot |
| B-3 | High | "Water holding +0.12" is a harvest-quality multiplier only; persisted soil water/leaching never read biochar |
| B-4 | High | 730-day cost fully expensed in a 365-day scored horizon; no residual NAV or amortisation; economics unevidenced |
| B-5 | Medium | Expired amendment records are never pruned; the lifetime 6-record cap permanently locks the field |
| B-6 | Medium | Duplicate price authority: profile `costCentsPerAcre` vs catalog JSON; charge bypasses the run catalog |
| B-7 | Medium | Schema over-advertisement: paging/zone/soil/named-lot args admitted and silently ignored |
| B-8 | Medium | Accepted application window and an "empty inventory → `order_input`" hint are not disclosed in observation/status |
| B-9 | Low | Same-day duplicate application returns `OK` with `costCents: 0` instead of a specific duplicate code |
| B-10 | Low | Invariants do not validate `appliedYearIndex`, `durationDays` or `untilYearIndex` |

Exact fixes and positive/negative regressions: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence matrix (compact)

| Anchor | Resolves | Live caller | Evidence class |
|---|---|---|---|
| `AMENDMENT_PROFILES#biochar` | yes (9800 / 1.07 / +0.12 / 730d) | `applySoilAmendment`, observation | source-verified |
| `soil_amendment.json` biochar row | yes (9800¢, unit `acre`, coop_standard) | `get_input_market`, `applySoilAmendment` price | source-verified |
| `apply_soil_amendment` tool | yes (`field_work`, phase `M/A/E`) | dispatcher registry | source-verified |
| `order_input` / `placeInputOrder` | yes | `deliverDueInputOrders` ← `createMarketSystem` | source-verified |
| `amendmentUptakeFactor` | yes | `agronomy.ts#createAgronomySystem` quality | source-verified |
| `amendmentWaterFactor` | yes | `agronomy.ts` `waterQuality` only | source-verified |
| `amendmentAlerts` | yes | `observe-views.ts` observation tail | source-verified |
| `applySoilAmendment` | yes | `apply_soil_amendment`, `applyFinishedCompost` | source-verified |
| `assertStateInvariants` | yes | `runTick` + dispatcher post-handler | source-verified |
| `OUT_OF_WINDOW` code registration | **no** | — | source-verified (B-1) |

## Report contents

- [verification.md](verification.md) — anchor, file, symbol and doc verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings + fixes + regressions
- [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md)
- [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md)

## Method note

- Every `src/...ts#symbol` cited by the prompt was resolved in the current tree
  and its caller set inspected with `rg`.
- The two tool schemas (`apply_soil_amendment`, `get_amendment_status`) were
  materialised from the live registry builder with `bun -e` (pure schema
  construction, no run state, no dispatcher probe) to confirm the advertised
  property set. That output is recorded as source-derived, not runtime-probed.
- No source, test, catalog, config or `lat.md/` file was modified.

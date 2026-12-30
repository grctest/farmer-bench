# Biochar (`biochar`, 9,800¢/acre) — FarmBench individual-entity audit

Static, source-first audit of the single input entity **`biochar`** for
`prompts/plan-prompt/input-05-biochar.md`. Re-derived from the current `src/`
and `lat.md/` tree on 2026-12-29.

Fixed audit frame (source only, no dispatcher probe):

- Seed / ruleset / opening / horizon: `farmbench` standard opening, 365 days,
  ruleset `realism_v1` (as published in `README.md`, `lat.md/simulation.md`).
- Evidence class: **source-verified** for every claim below.
  **Committed-artifact** used only where cited (dated unit-test descriptions in
  `lat.md/tests/**`). **Runtime-probed: none.** No fixed-seed dispatcher probe
  was authorised or run.

## Overall verdict

**Partially functional**

The biochar identity, purchase path, application record, harvest-quality effect,
observation slice and tick invariants exist and are wired. The loop does not
close cleanly end to end: an out-of-window application is rejected with an
unregistered result code and surfaces as a **HARNESS_ERROR** (attempt-level
harness fault), a purchased inventory lot that does not exactly cover the field
acres is stranded and the cash is charged a second time, the advertised
"water holding" effect never touches persisted soil water, the 730-day cost is
fully expensed inside a 365-day scored horizon with no residual NAV, and the
economic result is not evidenced.

- **Technical support: partial.** 11 readiness gates checked; the identity,
  purchase, ledger, observation slice and invariant gates pass; application
  mechanics, best/worst use, enterprise interaction, observation completeness
  and recovery are partial.
- **Economic result: not established.** No fixed-seed reconciliation of
  purchase + application cost against yield/quality gain exists, and the
  source arithmetic (Stage 8) cannot show biochar is profitable inside a
  365-day horizon.

## Stage verdicts

| Stage | Document | Verdict |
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

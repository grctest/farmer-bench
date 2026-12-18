# Stage 2 — Covenant tests (previews vs Night check, remedy, cure, default)

**Gate result:** Fully functional for the Night path; Partial for the public preview path (SCHEMA-01). No runtime probe; all claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ (preview partial) | `get_lender_status` advertises `covenants`, `covenantInputs`, `covenantBreached`, `nextCovenantCheckDay` (`finance.ts:1662-1769`); what-if inputs missing from schema → [SCHEMA-01] | source-verified |
| Reachable | ✔ | `checkLenderCovenants` has a single live caller: `src/farmbench/engine/finance/lending-night.ts:165` inside `covenantsNight`, composed by `createFinanceSystem`; `covenantsNight` runs every Night | source-verified |
| Executed | ✔ | `src/farmbench/engine/lender.ts:1076 checkLenderCovenants`; day<306 short-circuits except day 275 (`lender.ts:1081-1098`); day≥306 prices breaches (`:1099-1255`) | source-verified |
| Effective | ✔ | `covenantResults` (`lender.ts:475`) evaluates 7 tests from `CovenantInputs`; `covenantRemedy` (`lender.ts:546`) posts `professional_fees`/`cash` waiver fee (`:1157-1173`), sets `lender_spread_step_up_pts` (`:1194-1199`), stamps `LENDER_CURE_BY_PREFIX<year>:313` (`:1191`) | source-verified |
| Observable | ✔ | `COVENANT_WAIVER` notice (`:1201`), `COVENANT_DEFAULT` notice (`:1239`), `COVENANT_CHECK` deadline in observation (`observe-alerts.ts:1079`) and conditionally in `get_upcoming_obligations` (`finance.ts:275`) → [OBS-01] | source-verified |
| Settled | ✔ | Balanced ledger posting; `cashCents` re-derived from `accountBalanceCents(ledger,'cash')` (`:1179`); `assertStateInvariants` before commit (`dispatcher.ts:1618`) | source-verified |
| Repeatable | ✔ | Day-306 branch is idempotent: year breach markers are rebuilt from current results (`:1102-1108`), waiver charged once (`hasYearWaiver`/`unpriced`, `:1129-1141`), default guarded by `defaultKey` (`:1215`, `:1223-1226`), markers cleared when cured (`:1109-1127`) | source-verified |

## Exact rules (source-derived arithmetic)

- Thresholds `COVENANT_THRESHOLDS` (`lender.ts:97`): working capital ≥ 500,000c; debt/NAV ≤ 0.6; current ratio ≥ 1.2; capex ≤ 200,000c. `capexCents` comes from `programsState.funds['capex_cents']` (`lender.ts:1053`), reset to 0 on day 1 by `covenantsNight` (`lending-night.ts:155-164`), so capex is crop-year scoped.
- `covenantResults` uses state-derived `currentAssets`/`currentLiabilities`, `totalDebt = debtCents + termLoanCents + accruedInterest` (`lender.ts:1024-1044`); `newDebtWithoutConsent` from year-scoped marker `new_debt_without_consent:<year>` (`lender.ts:1054-1058`, `covenant-markers.ts:35-46`); `insuranceMaintained` from `cropPolicyActiveFor(state, cropId)` (`lender.ts:1061`); `collateralSoldWithoutConsent` from year-scoped marker (`:1062`).
- Breach ordering is the fixed array order at `lender.ts:486-530`; `covenantRemedy(chargeCount)` charges `25,000 × count` fee and a flat 1-point step-up (`lender.ts:558-563`).
- Cure-by = `COVENANT_CHECK_DAY (306) + CURE_WINDOW_DAYS (7) = 313` (`lender.ts:562`). Default only when `clock.day > cureByDay` and no `covenant_default:<year>` marker (`lender.ts:1223-1226`). All within the 365-day horizon — no "beyond horizon" impossibility.
- Day-275 pre-check records `covenant_breach_open:<year>:<name>` markers so the rollover can read them (`lender.ts:1084-1097`); it does **not** charge a fee. Pricing waits for day 306.

## Read-only preview vs Night check

Source-verified: `get_lender_status` computes `covenantInputsFromState(state, navCents)` and `covenantResults(...)` for display (`finance.ts:1528`, `:1536`) and never posts; `checkLenderCovenants` is only invoked from `covenantsNight` and is the only path that writes markers, waiver fees, step-ups, cure deadlines and defaults. The what-if preview re-derives only `debtCents` (and optionally an `ebitdaCents`/`maxRatio` legacy check) when a covenant override key is supplied (`finance.ts:1560-1589`) — but those keys are absent from the provider schema (SCHEMA-01).

## LEND-01 status (prior lead, re-derived)

**Historical lead:** "an unconsented operating-line draw writes a permanent `new_debt_without_consent` marker that keeps breaching later years."

**Source-verified current state:** the marker is written year-scoped (`withCovenantMarker` → `covenantMarkerKey(marker, state.clock.yearIndex)`, `covenant-markers.ts:68-81`), read year-scoped (`covenantInputsFromState`, `lender.ts:1054`), and is removed either on cure (`withoutCovenantMarker`, `lender.ts:1110-1114`, which clears all years) or when the breach is charged (`waivedMarkers` filter, `lender.ts:1149-1156`). It therefore does **not** survive into later years as a re-breach marker. The prior wording is **not reproduced**.

**What does reproduce:** the *consent* marker is permanent and global — see [LEND-01 in findings-and-fixes.md](findings-and-fixes.md). The unconsented draw at `finance.ts:467` is genuine, but the durable defect is the unscoped `lender_consent:new_debt` key at `finance.ts:435`, which lets a single consented draw suppress `no_new_debt` forever.

## Fixes & regressions

See [findings-and-fixes.md](findings-and-fixes.md) for LEND-01, SCHEMA-01, OBS-01.

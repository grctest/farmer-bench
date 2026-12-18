# Stage 5 — Cross-instrument gates

Verdict: **Partially functional** — the lien sale guard and six of seven covenant inputs are live, but `no_collateral_sale_without_consent` has no writer, so that published covenant can never breach (F-01, High).

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/finance.md`: seven covenants including "collateral sales without consent"; "a pledged asset cannot be sold until a released lien is recorded." `lat.md/enterprise-economics.md#Final energy settlement guards`: `powerExportLienBlock` gates both export tools on lien release. `lat.md/information-programs.md#Insurance`: `cropPolicyActiveFor` excludes cancelled/lapsed/wrong-crop policies from the insurance-maintained covenant.

## Complete trace

- Public tools/actions: every sale tool (stage 3 enumeration) is gated; `borrow_operating_line` (`finance.ts:400–467`) checks the lender line/headroom; `get_lender_status` discloses the gates.
- Registration/availability: `lienSaleGuard` is exported by `lender.ts:844` and re-exported in `public/engine.ts`; no placeholder.
- Handler/engine gates:
  - Lien: `lender.ts#lienSaleGuard:844`, `#lienSaleDecision:856`, `#pledgedSaleAllowed:945`, `#lienSaleStatusForLot:893`, `#fishLienSaleGuard:924`; 22 call sites enumerated in stage 3. Every refusal returns the unchanged state and `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`.
  - Covenant input derivation: `lender.ts#covenantInputsFromState:1018` builds `workingCapitalCents`, `debtCents`, `navCents`, `currentRatio`, `capexCents` (from `programsState.funds.capex_cents`), `newDebtWithoutConsent` (`hasCovenantMarker(COVENANT_NEW_DEBT_MARKER, year)`), `insuranceMaintained` (`cropPolicyActiveFor`), and `collateralSoldWithoutConsent` (`hasCovenantMarker(COVENANT_COLLATERAL_SALE_MARKER, year)` at `:1062–1066`).
  - Thresholds: `lender.ts#covenantResults:475` applies `COVENANT_THRESHOLDS:97` (500,000¢ / 0.6 / 1.2 / 200,000¢) and the three boolean covenants.
  - Writer check: `withCovenantMarker` exists at `covenant-markers.ts:68` but its **only** caller is `finance.ts:467` for `COVENANT_NEW_DEBT_MARKER`. A repo-wide search for the literal `collateral_sold_without_consent` finds only its declaration (`covenant-markers.ts:32`) and a read (`finance.ts:446`, `lender.ts:1064`). No code ever writes `collateral_sold_without_consent:<year>`, so `collateralSoldWithoutConsent` is always false and the seventh covenant can never breach.
  - Insurance gate: `insurance-engine.ts#cropPolicyActiveFor` (imported at `lender.ts:33`); `eligibleCollateralFromState` also excludes cancelled/lapsed/wrong-year policies from insured growing crop collateral (`lender.ts:284–290`).
  - Energy gate: `tools/registry/diversification.ts#powerExportLienBlock:88` checks `lienSaleGuard` against `power_export` and every converted energy-site id, returning `SALE_REQUIRES_LIEN_RELEASE` with `release_lien`.
- Scheduler/Night: `covenantsNight` (`lending-night.ts:149`) evaluates all seven inputs nightly from day 306; the boolean collateral input is structurally always false.
- Persisted state/invariants: `programsState.applications` marker year scoping via `covenantMarkerKey` (`covenant-markers.ts:35`); `invariants-extra.ts:1966` validates the `collateral_sold_without_consent:` prefix shape. No invariant requires the marker to be written on a completed unconsented sale.
- Observation/alert: `get_lender_status.covenants` (`finance.ts:1663`) publishes all seven covenant results; `lenderObservation.enforcementActive` (`observe.ts:3994`) reflects breaches/default. Because the seventh covenant cannot breach, its readout is permanently green — materially misleading to an agent relying on it.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Lien guard gates all sale outlets, non-destructively | stage 3 enumeration (22 sites) | source-verified | pass |
| Numeric thresholds and insurance gate are state-derived | `lender.ts#covenantResults:475`, `#covenantInputsFromState:1018` | source-verified | pass |
| New-debt covenant has a live writer on completed draws | `finance.ts:436–467` | source-verified | pass |
| No writer for `collateral_sold_without_consent` marker | `covenant-markers.ts#withCovenantMarker:68` only called at `finance.ts:467`; literal search only declarations/reads | source-verified | **F-01 (High)** |
| Power-export lien gate is live | `diversification.ts#powerExportLienBlock:88` | source-verified | pass |

## Findings in this stage

- **F-01 (High)** — `no_collateral_sale_without_consent` is advertised and published in `LENDER_COVENANTS`/`covenants`, but no code path writes its year-scoped marker, so it can never breach. The prior LIEN-A fix removed the marker from *refused* sale branches (correct) but left no writer at all. Fix and regressions in `findings-and-fixes.md`.

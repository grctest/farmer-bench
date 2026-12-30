# Stage 1 — Identity and terms

## Scope

The instrument is `collateral and lien`: the pledge and lien-release gate on every asset sale. This stage checks that its terms are catalog-/state-derived and exposed by `get_lender_status`, not taken from a caller label.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| Registry | `pledge_collateral` (`finance-credit.ts:957`), `release_lien` (`:1088`), `pay_off_lien` (`:1211`), `record_warehouse_receipt` (`:1676`), aliases `record_collateral_pledge` (`:1723`) and `record_lien_release` (`:1735`), `get_lender_status` (`finance.ts:1572`). Exactly one entry per name. | `source-verified` |
| Domain / phase | All collateral actions are `domain: 'finance'`, `phase: 'M/A/E'`; `get_lender_status` is `phase: '*'`. `availableToolsForState` (`registry.ts:1092`) admits them: `isAgentAdmitted` is true, no `available` predicate and no `prerequisite` rejects them. | `source-verified` |
| Validation / normalization | `validateToolArgs` (`runner/tool-validation.ts`) uses the provider schema; `normalizeToolArgKeys` (`tools/registry-types.ts:270`) mirrors `collateral_id → collateralId` and `loan_id → loanId` before the handler. | `source-verified` |
| Terms source | `LENDER_COVENANTS` (`lender.ts:86`) has seven names; `COVENANT_THRESHOLDS` (`:100`) is 500,000¢ / 0.6 / 1.2 / 200,000¢; `COVENANT_CHECK_DAY` (`:108`) is 306; `CURE_WINDOW_DAYS` (`:111`) is 7; `GUARANTEE_FEE_BPS` (`:1487`) is 150; `ADVANCE_RATE_PCT` (`:58`) is `COLLATERAL_ADVANCE_PCT / 100` with `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts:973`); `OPERATING_LINE_DUE_DAY` (`:54`) is 275; review window `REVIEW_WINDOW_OPEN_DAY` 1 / `REVIEW_WINDOW_CLOSE_DAY` 30 (`:48`, `:51`). | `source-verified` |
| Status readout | `get_lender_status` builds `covenants: covenantResults(covenantInputsFromState(state, navCents))` (`finance.ts:1749`; `lender.ts:509`, `:1116`), so each covenant ships its `observed` value and its published `threshold`; `nextCovenantCheckDay: COVENANT_CHECK_DAY` (`:1852`); `primePct: DEFAULT_PRIME_PCT`; `rateBps` from `operatingLineRateBps`; `guarantee` from `lenderReadoutExtras` (`lender.ts:1585`). | `source-verified` |
| Caller-supplied terms | `pledge_collateral` ignores caller `collateralValueCents` / `collateral_value_cents` and echoes them in `ignoredArgs`; `get_lender_status` only honours override inputs under `whatIf: true`, and returns `recorded` separately; `whatIf` is not a state mutation. | `source-verified` |
| Persistence | Terms are code constants; position state is `programsState.applications` (`collateral_pledge:<id>`, `collateral_secured:<id>:<loanId>`, `lender_payoff:<id>`, `lien_release:<id>`) plus `funds` (`collateral_value:<id>`). No term is persisted per run, so a state restore keeps the same terms. | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Collateral actions expose one registry entry each | Pass | `source-verified` |
| Phase/domain gate admits the actions | Pass — finance, M/A/E (readout `*`) | `source-verified` |
| Seven covenants and four thresholds match published values | Pass | `source-verified` |
| `COVENANT_CHECK_DAY = 306` and cure window = 7 days (313) | Pass | `source-verified` |
| `GUARANTEE_FEE_BPS = 150` used in `guaranteePricingCents` | Pass | `source-verified` |
| Terms visible in `get_lender_status` | Pass for covenant names/thresholds/check day/advance rate; guarantee fee only appears as a priced `feeCents` when a `whatIf` guarantee is requested | `source-verified` |
| Caller cannot set rate, price, premium or deadline | Pass | `source-verified` |
| Pledge/release records carry dates | **Fail — LIEN-14** | `source-verified` |

## Findings in this stage

- **LIEN-14 (Low)** — `recordCollateralPledge` / `recordLienRelease` persist only `collateral_pledge:<id>` and `lien_release:<id>`, with no year/day, so the status readout cannot show when a pledge began. See [findings-and-fixes.md](findings-and-fixes.md).
- **Observation (not ranked)** — the raw `GUARANTEE_FEE_BPS` value is not returned by `get_lender_status` in recorded mode. The computed `feeCents` is returned when a `whatIf` guarantee is priced, so the term is not caller-supplied; this is a disclosure nit, not a state bug.


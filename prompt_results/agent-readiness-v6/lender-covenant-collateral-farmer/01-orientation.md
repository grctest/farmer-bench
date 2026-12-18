# Stage 1 — Orientation (`get_lender_status`, `get_credit_status`, `get_upcoming_obligations`)

**Gate result:** Partially functional (Exposed ✔ / Reachable ✔ / Executed ✔ / Effective ✔ / Observable ✖ partial / Settled ✔ / Repeatable ✔).
Runtime was **not re-probed**; every claim below is **source-verified** from current source.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ | `src/farmbench/tools/registry/finance.ts:1500` (`get_lender_status`), `:1262` (`get_credit_status`), `:1131` (`get_upcoming_obligations`); all in `financeToolEntries` spread once into `TOOL_REGISTRY` via `src/farmbench/tools/registry.ts:168`, no `placeholder`/`agentSafe` gate | source-verified |
| Exposed (partial) | ✖ | `get_lender_status` has **no hand-written `inputSchema`**; `src/farmbench/tools/registry.ts:435 fallbackInputSchema` → `:346 readToolArgKeys` narrows provider keys to `READ_ARG_ALLOWLIST`/described words, dropping `whatIf`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`, `debtCents`, `ebitdaCents`, `maxRatio`, `filedDocuments`, `day`, `openBreaches`, `tierCapCents`, `rating`, `receivablesCents`, `inventoryCents`, `haircutPct` → [SCHEMA-01] | source-verified |
| Reachable | ✔ | All three phase `'*'` or read-only; `availableToolsForState` (`registry.ts:1054`) has no domain/prerequisite gate for finance reads; no cash/certification prereq | source-verified |
| Executed | ✔ | `src/farmbench/runner/dispatcher.ts:1361 normalizeToolArgKeys` → `:1362 validateToolArgs` → `:1556 tool.invoke`; dry-run isolation via `src/farmbench/tools/dry-run.ts:27 invokeDryRun` (finance is in `DRY_RUN_DOMAINS`, `input-schema-fallbacks.ts:328`) | source-verified |
| Effective | ✔ | `covenantInputsFromState`, `borrowingBaseFromState`, `computeNav`, `lenderLineLimitCents`, `lenderLineSpreadPts`, `upcomingObligationItems` all read live state; what-if branches never write (`state` returned unchanged at `finance.ts:1411`, `:1658`) | source-verified |
| Observable | ✖ partial | `get_lender_status` returns covenant results, inputs, NAV, package, band, rollover, pledged collateral, next covenant check day (`finance.ts:1661-1769`); `get_upcoming_obligations` names `line_due`/`covenant_check` **only inside `if (termLoans.length > 0)`** (`finance.ts:273-280`) → [OBS-01]. Observation alerts still publish lender deadlines (`src/farmbench/engine/observe-alerts.ts:1061-1084`) | source-verified |
| Settled | ✔ | Reads only; no postings. `assertStateInvariants` runs before commit on mutated state (`dispatcher.ts:1618-1640`) | source-verified |
| Repeatable | ✔ | Pure reads; idempotent; what-if isolation verified structurally (no `postLedgerEntry` in either read handler) | source-verified |

## Complete trace

- **Public tool / exact schema.**
  - `get_lender_status` — domain `finance`, action `get_lender`, phase `'*'`, **generated** schema. Provider-visible keys are narrowed to paging/date/id keys (e.g. `cursor`, `limit`, `fromDay`, `toDay`, `yearIndex`, `zone_id`); handler reads 13 what-if keys that the provider cannot express. `validationInputSchema` for a read tool is `aliasExpandedSchema(inputSchema)` (`registry.ts:882`), so dispatch rejects those keys too.
  - `get_credit_status` — domain `finance`, action `get_credit`, phase `'*'`, schema from `schemaWithExtraArgs('get_credit_status','finance',{amount})` (`finance.ts:1268`), so **all** fallback keys plus `amount` are advertised, including `whatIf`/`rating`/`product`.
  - `get_upcoming_obligations` — domain `finance`, action `get_obligations`, phase `'*'`, `readOnly: true`, closed schema `horizonDays`/`horizon_days` 1..365 plus `dry_run` (`finance.ts:1138`).
- **Registration / availability:** single registration each in `financeToolEntries`; `TOOL_BY_NAME` throws on duplicates (`registry.ts:908-917`); no `available` predicate on any of the three.
- **Handlers:** `finance.ts:1505` / `:1271` / `:1153`.
- **Engine mutation:** none (all return `state` unchanged).
- **Scheduler/Night caller:** n/a for reads; the values they expose are written by `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:149`) and `interestAccrualNight` (`:63`).
- **Persisted state / invariants:** `programsState.applications` markers (`lender_doc:`, `collateral_pledge:`, `lien_release:`, `covenant_breach_open:`), `programsState.funds` line-limit/spread keys, `finance.debtCents`, `finance.termLoans`; validated by `src/farmbench/engine/state/invariants-extra.ts:1970 assertProgramsState`.
- **Observation/alert:** `src/farmbench/engine/observe.ts:3971` validates the `get_lender_status` enabling-tool hint; `observe-alerts.ts:1076`/`:1083` name it for line-due and covenant-check deadlines; `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS`, `LIEN_RELEASED`, `COVENANT_BREACH` all map to it (`observe-alerts.ts:4451-4479`).
- **Ledger/NAV settlement:** `computeNav(state).total` is the covenant NAV input (`finance.ts:1524`, `:1319`); no posting occurs on a read.

## Notes on what a covenant keeper actually sees

Source-verified: `get_lender_status` publishes live NAV, covenant inputs/observed-vs-threshold results, borrowing base, package gaps (`missing` documents), review-window flag, standing band, rating, persisted line limit/spread, pending-due item, pledged-collateral value/release/payoff flags, `enforcementActive`, and `nextCovenantCheckDay = 306`. Pending credit disbursements are separately exposed by `get_credit_status` (`pendingCents`, `termLoans`, `defaultedLoanId`) and by `src/farmbench/engine/credit.ts:861 creditPledgeView` on the pledge seam.

Source-verified limitation: the `whatIf` branch recomputes `effectiveBase` from caller `receivablesCents`/`inventoryCents` via the legacy `borrowingBaseCents(...haircutPct)` helper instead of `borrowingBaseFromState`, so a hypothetical base is not the same computation as the recorded base — acceptable as an explicit hypothetical, but the keys needed to trigger it are not advertised (SCHEMA-01).

No runtime probe was run; the "live NAV / what-if isolation" statements are structural, not observed.

# Stage 1 — Orientation and live lender state

**Stage verdict:** Partially functional. The three orientation tools are registered, phase-open, read-only, and derive their recorded economics from farm state. However, the credit-status read coerces a recorded D rating to C, does not publish the per-item pending disbursement list, and the lending status omits the active pledged-collateral headroom from the headline borrowing capacity.

## Tools and exposure matrix

| Surface | Exact schema and registration | Availability | Handler | Engine/state read | Evidence | Gate result |
| --- | --- | --- | --- | --- | --- | --- |
| `get_lender_status` | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; `schemaWithExtraArgs('get_lender_status', 'finance', …)` accepts `whatIf`, `filedDocuments`, covenant and guarantee what-if overrides (including `guaranteePct`) | Finance domain, phase `*`, no `available` predicate; admitted by `providerVisibleTools` and visible in `availableToolsForState` | `get_lender_status` handler | `borrowingBaseFromState`, `covenantInputsFromState`, `covenantResults`, `lenderPackageStatus`, `operatingLineLimit`, `operatingLineRollover`, `lenderReadoutExtras` | `src/farmbench/tools/registry/finance.ts#get_lender_status`; `src/farmbench/engine/lender.ts#covenantInputsFromState` | Exposed / reachable / effective for recorded reads; **partial** for draw capacity and term-loan-only covenant exposure |
| `get_credit_status` | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; explicit `schemaWithExtraArgs` plus `amount`; accepts `whatIf`, `rating`, `product`, `amountCents`, filing flags | Finance domain, phase `*`, read-only by `get_` prefix | `get_credit_status` handler | `creditRatingFromApplications`, `commercialDenialOnRecord`, `creditProductAvailable`, `creditDecision`, `creditRateBps`, `operatingLineRateBps`, `lenderLineLimitCents` | `src/farmbench/tools/registry/finance.ts#get_credit_status`; `src/farmbench/engine/credit.ts#creditDecision` | Exposed / reachable; **partial** because D is coerced to C and pending items are not enumerated |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; closed schema with `horizonDays` / `horizon_days` and `dry_run` | Finance domain, phase `*`, `readOnly: true` | `get_upcoming_obligations` handler | `upcomingObligationItems`, `upcomingNamedDeadlines`, `coopDefaultExposure` | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/observe-alerts.ts#upcomingNamedDeadlines` | Exposed / reachable / source-verified; operating-line due day appears in `deadlines`, not the payable-item total |

## End-to-end trace

### `get_lender_status`

1. **Exposure:** one registry entry in `financeToolEntries`, finance domain, phase `*`, read-only by name prefix. No shadow registration exists; `TOOL_BY_NAME` rejects duplicates at module load (`src/farmbench/tools/registry.ts#TOOL_BY_NAME`).
2. **Reachability:** `availableToolsForState` applies phase and domain gates; finance has no prerequisite domain. The tool is reachable in every phase.
3. **Execution:** `invokeTool` validates cropped schema, normalizes aliases through `normalizeToolArgKeys`, and dispatches to the handler. The handler uses only state and catalog-provided named lender identity.
4. **Recorded economics:** it calls `computeNav`, `covenantInputsFromState`, `covenantResults`, `lenderPackageStatus`, `lenderStandingBand`, `operatingLineLimit`, `operatingLineRollover`, `borrowingBaseFromState`, `operatingLineRateBps`, `lenderLineLimitCents`, and `lenderLineSpreadPts`. The recorded fields are separated from `whatIf` fields.
5. **What-if isolation:** with `whatIf: true`, overrides are evaluated synthetically; no state is written. The response carries `recorded` and `hypothetical` sections. It also accepts `guaranteePct`, `guaranteedAmountCents`, and `baseRateBps` through its generated schema; the guarantee result is a quote, not a mutation.
6. **Observation and settlement:** the recorded read is an observation of existing state; it does not post to the ledger. NAV and covenant inputs come from current state and ledger projections.
7. **Known gaps:** the top-level `borrowingBaseCents` is the unpledged eligible base from `borrowingBaseFromState`. `borrow_operating_line` adds `pledgedCollateralHeadroomCents` to the draw ceiling, but `get_lender_status` does not publish that effective ceiling, so a post-pledge status read can look smaller than the amount the draw tool will allow. This is **source-verified** and tracked as LCF-12.

### `get_credit_status`

1. **Exposure and reachability:** same finance group, read-only by name, phase `*`.
2. **Execution:** it calculates recorded rating, denial status, filings, pending disbursement total, and authoritative product. It runs `commercialDenialReason`, `creditProductAvailable`, `creditDecision`, `creditRateBps`, `operatingLineRateBps`, and lender standing terms.
3. **Defect:** the recorded D rating is rewritten to C at `src/farmbench/tools/registry/finance.ts#get_credit_status` (`authoritativeRating`, `rating`). `request_credit` hard-denies any D-rated application with `NO_NEW_CREDIT` before calling the underwriting decision (`src/farmbench/tools/registry/finance-credit.ts#request_credit`). The status read can therefore present a C-grade decision/availability that the mutation path will refuse. This is **source-verified** and tracked as LCF-04.
4. **Pending disbursements:** the handler sums due `credit_disbursement` rows into `pendingCents` and then uses that sum as the status query amount. It does not return the scheduled rows, their product, or due dates. The status required by the persona ("verify pending disbursements") is therefore incomplete. This is **source-verified** and tracked as LCF-07.

### `get_upcoming_obligations`

1. **Exposure and reachability:** one finance entry, phase `*`, `readOnly: true`.
2. **Execution and content:** `upcomingObligationItems` aggregates unpaid wages, scheduled payables, recorded obligations, term-loan balances, crop premiums, non-crop policies, fixed lease installments, property-tax installments, and mandatory-payment failures. `upcomingNamedDeadlines` separately publishes the review-window, operating-line due day, and covenant-check deadlines with `get_lender_status` or `file_lender_package` enabling hints.
3. **Settlement:** read-only; no write. The payable items are also folded into `Observation.cashFlow` by the observe path.
4. **Gap:** the operating line's own due date is present only in the `deadlines` array, while `items` contains term loans. It is therefore discoverable but not part of the payable total. This is an observability friction, not a blocked mutation (**source-verified**).

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | All three tools exist once in the finance registry, are phase-open, and `get_` tools are read-only. |
| Reachable | Pass | No finance prerequisite, certification, capacity, inventory, or hidden-state gate blocks the reads. |
| Executed | Pass (read-only) | Dispatcher validates and normalizes; handlers execute. |
| Effective | Partial | `get_lender_status` derives covenant and borrowing-base values from state, but credit status can disagree with `request_credit` on D ratings. |
| Observable and recoverable | Partial | Enabling tools are named; pending disbursement details are missing, and the effective borrowing capacity after a pledge is not shown. |
| Settled and durable | Pass | Read-only; no settlement is expected. |
| Repeatable and economical | Partial | The orientation tools are deterministic and callable every phase; no runtime probe was authorized to establish full-year usability. |

## Evidence class

All claims in this file are **source-verified** against the current source, plus the design contract in `lat.md/finance.md` and `lat.md/finance-night.md`. No `runtime-probed` or `committed-artifact` claim is made.

# Stage 2 — Opening and eligibility

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## What "opening" means for this instrument

There is no opening tool for the operating line. `request_credit` explicitly refuses it: `REQUESTABLE_CREDIT_PRODUCTS` excludes `operating_line`, and the refusal text says "operating_line uses borrow_operating_line" (`src/farmbench/tools/registry/finance-credit.ts` `:110-121`, `:183-195`). The facility is created by the scenario (`scenario.ts` `:771-779`), and `borrow_operating_line` both draws and effectively acts as the opener.

## Trace

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Opening state | cash 10,000,000¢, debt 0, line 5,000,000¢, termLoans [] | `scenario.ts#buildStartingState` (`:82-83`, `:771-779`) | source-verified |
| Draw tool | `borrow_operating_line`, phase `M/A/E`, schema keys `amountCents`, `amount`, `consent`, plus generated vocabulary | `tools/registry/finance.ts#financeToolEntries` (`:367-484`), `input-schema-fallbacks.ts` (`:146`) | source-verified |
| Required args | `[['amountCents','amount']]` through `REQUIRED_TOOL_ARGS` → `withDeclaredRequiredArgs` | `tools/registry.ts` (`:578`, `:795-839`) | source-verified |
| Availability predicate | Phase `M/A/E` only (`isToolAvailableInPhase`); no state prerequisite, no `available()` gate; blocked only when the run is bankrupt (`isTerminatedCallBlocked`) | `tools/registry-types.ts#isToolAvailableInPhase` (`:136-163`), `runner/invoke-guards.ts#isTerminatedCallBlocked` (`:17-24`) | source-verified |
| Handler checks | (1) `amount` safe integer; (2) persisted package limit + collateral headroom; (3) `operatingLineCents + collateral headroom`; then engine draw | `finance.ts` (`:376-482`) | source-verified |
| Engine mutation | `borrowOperatingLine`: positive safe-integer amount, headroom check, one balanced posting `cash` debit / `operating_loan` credit, `debtCents += amount` | `engine/finance.ts#borrowOperatingLine` (`:274-312`) | source-verified |
| Cash movement | Exactly one posting per successful draw; `cashCents` is not re-read from the ledger but `applyEffects` posts and reconciles | `finance.ts` (`:291-311`) | source-verified |
| Rejected draw | Handler returns the input state on `LOAN_LIMIT_EXCEEDED`/`INVALID_AMOUNT`; engine throws `RangeError`/`ToolInputError` **before** `applyEffects`, so nothing posts | `finance.ts` (`:398-432`, `:476-482`), `engine/finance.ts` (`:279-290`) | source-verified |
| Eligibility gates | **None consulted**: no `creditProductAvailable`, no rating check, no covenant-default check, no review-window check. `consent` conditions are checked only to decide whether to write the consent marker | `finance.ts` (`:435-463`), `credit.ts#creditProductAvailable` (`:779-810`) | source-verified |
| Unique id / dates | No position id, no per-draw rate, no per-draw maturity. The ledger posting carries day/phase/tick and a `POST-` id; the facility ceiling and rollover day are the only dates | `ledger.ts#postLedgerEntry` (`:249-257`), `lender.ts#OPERATING_LINE_DUE_DAY` (`:51`) | source-verified |
| Invariant | Negative/unsafe counter sweep includes `finance.debtCents` and `finance.operatingLineCents`; no debt-to-ledger parity | `state/invariants.ts#assertSummaryInvariants` (`:242-273`), `#assertNonNegative` (`:1523-1549`) | source-verified |

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| A rejected draw posts nothing | Handler returns the same state object on every rejection; engine validates before posting | source-verified |
| A successful draw posts once | One `applyEffects` post effect with a two-legged balanced entry | source-verified |
| Opening is eligibility-gated | **No** — the only gates are capacity; a D-rated or covenant-defaulted farm can draw | source-verified |
| The line records a dated position | **No** — aggregate scalar only; the ledger journal is the only per-draw history | source-verified |
| The line can be opened in year 2+ | Yes — `operatingLineCents` persists across year boundaries; nothing resets it | source-verified |

## Findings

- **OLC-06** (Medium) — no rating/eligibility gate on line draws.
- **OLC-02** (High) — an unconsented draw silently records a covenant input; see the rollover chain in stage 4.
- **OLC-12** (Low) covers the related readout drift: `get_credit_status.availableLineCents` ignores the persisted package limit and pledged headroom, so the readout understates what `borrow_operating_line` will allow.

## Stage verdict

**Partially functional.** Capacity checks and single-post semantics pass; eligibility and position identity are missing.

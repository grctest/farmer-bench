# Stage 07 — Observation and alerts

**Verdict: Partial — state disclosed, schema parity and whatIf caveat.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `get_lender_status` discloses terms, collateral, lien release, deadlines | `finance.ts#getLenderStatus:1029-1188` | Returns `borrowingBaseCents`, `covenants`, `covenantInputs`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, `pledgedCollateral` with `lienRelease`, `primePct`, `rateBps`, `nextDue` | S |
| `buildObservation` discloses deadlines | `finance.ts#namedDeadlines:199-207`, `engine/observe.ts#buildObservation` | `line_due`, `covenant_check`, `loan_due:<id>` with `get_lender_status` enabling tool | S |
| Alert codes | `finance.ts:285` enabling hint on limit breach; `COVENANT_COLLATERAL_SALE_MARKER` via `credit.ts#withCovenantMarker` | Specific rejection + enabling tool | S |

## Complete trace

- **Tool / schema**: `get_lender_status` (`'*'`, readOnly); generated fallback schema omits `rating`/`guaranteePct` though handler reads them under `whatIf` (LIEN-01).
- **Handler / read**: `finance.ts:1034-1188`; no mutation.
- **Night caller**: none; observation rebuilt per round.
- **Persistence**: read-only; `whatIf` does not persist (`finance.ts:1065-1098`).
- **Observation / alert**: `get_upcoming_obligations` high-severity finance alert when payables exceed cash (CA `finance.md`).
- **Ledger / NAV**: `navCents = computeNav(state).total` is published (`finance.ts:1040`) so covenant inputs are NAV-consistent.
- **Fix LIEN-02**: put caller-derived `whatIf` values under a distinct `hypothetical` object; leave the top-level `rateBps`/`rating` from persisted state.
- **Evidence class**: S; no runtime probe.

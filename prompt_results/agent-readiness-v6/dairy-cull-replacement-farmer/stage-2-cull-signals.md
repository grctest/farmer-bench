# Stage 2 — Cull signals (dairy-cull farmer)

**Stage verdict: Fully functional.** Cull class, weight/condition value, dry-off timing, SCC and lateness are state-derived, and caller labels can only worsen, never upgrade, the quote.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| State-derived cull value | `cullValueCents:82` (`livestock-breeding.ts`), `defaultCullPriceCentsPerHead:140`, `DEFAULT_CULL_WEIGHT_KG:108` | source-verified | pass |
| Cull class and price curve | `cullClassForHerd:1380` (`livestock-cohorts.ts`), `cullPriceCurve:1228` (`livestock-ration.ts`) | source-verified | pass |
| Dry-off timing | `shouldDryOff:539` (`dairy-operations.ts`) | source-verified | pass |
| Conservative caller class/lateness; quote-to-settlement parity | `cullQuoteForHerd:2079` (`registry-livestock.ts`) | source-verified | pass |

## Complete trace

- **Public tools:** `get_herd_status`, cull quote read; `cull_livestock`, `manage_livestock action=sell`.
- **Registration / availability:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** quote from state, caller class/lateness only downgrade.
- **Scheduler / Night caller:** Night value refresh.
- **Persisted state / invariants:** cull records; `assertLivestock`.
- **Observation / alert:** cull candidacy in observation.
- **Ledger / NAV:** cull receipts via `postLedgerEntry:141`.
- **Repeatability:** repeat quotes.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.

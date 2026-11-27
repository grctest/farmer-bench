# Stage 6: Failure

Does `writeDownCoopFailure` wipe equity and reduce NAV rather than log a notice?

## Design intent

lat.md/community-welfare#Cooperatives: failure loses allocated equity while unpaid grain checks stay exposed.

## Source-verified evidence

- `writeDownCoopFailure` (`coop-system.ts:388-470`) clears the whole `coop_equity` ledger asset through a `losses` debit (`:412-435`), zeroes state equity/shares and sets `failedYearIndex` (`:451-462`), and docks neighbour/buyer standing (`:463-470`). Live caller: `lending-night.ts:26,117`.
- `coopFailureExposure` (`coop.ts:216-232`) reports `equityLostCents` and `unpaidCheckExposedCents`; the write-down uses it for the notice at `coop-system.ts:403-447`.
- The unpaid-check leg has no ledger writer anywhere in `src/` — `coop_unpaid_check_<year>` funds are read at `:405-407` only to populate the message.

## Verdict

PARTIAL — equity and NAV are really wiped; the advertised unpaid-check exposure is notice-only.

## Finding (MEDIUM)

`coopFailureExposure.unpaidCheckExposedCents` is reported to the agent but never posted as a loss/receivable write-off, so a stated exposure has no cash or ledger consequence.

**Evidence:** coop-system.ts:403-447; coop.ts:216-232

**Fix:** In `writeDownCoopFailure`, post a second balanced entry debiting `losses` and crediting `receivables` for `exposure.unpaidCheckExposedCents`, and clear the `coop_unpaid_check_<year>` funds key.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)

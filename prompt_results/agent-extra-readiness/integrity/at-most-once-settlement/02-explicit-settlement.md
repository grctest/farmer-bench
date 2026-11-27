# Stage 2 — Explicit settlement

## Question

Does the explicit tool pay once and write `note: 'credits settled'`?

## Evidence

- **Source-verified:** `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1593-1674` — validates record exists (`:1607`), status verified (`:1610`), no prior marker (`:1613-1615`), known program (`:1616-1626`), positive payment (`:1631-1633`); posts `cash` debit / `other_income` credit (`:1634-1650`), sets `note:'credits settled'` at `:1651`, recomputes cash from the ledger at `:1657`.
- **Runtime-probed:** synthetic verified record `ECO-PROBE-explicit`, credits 100, program `eco-carbon-cover`: first call `OK`, `paymentCents:180000`, 1 ledger posting, cash `+180000`, record note set; second identical call `ALREADY_SETTLED` with no cash/posting change.

## Verdict

**Works.** No finding at this stage.

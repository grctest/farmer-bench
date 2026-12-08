# Stage 5 — Outcome

Does a fixed-seed year show real cash and NAV with no double-pay and forged per-acre rates ignored?

**Result: works (with a term/proration caveat).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured (not re-probed).

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| NAV bucket for active enrollments | `landEnterpriseNavBucket` | src/farmbench/engine/land-enterprises.ts:692-699 | source-verified |
| NAV bucket consumed by scoring | scoring | src/farmbench/engine/scoring.ts:616, 698, 748 | source-verified — audit line only, excluded from the NAV total (:700-722, :755-758) |
| Payment posted once per enrollment id | memo `land-payment:${id}` | src/farmbench/engine/land-enterprises.ts:245 | source-verified |
| No rate argument: only acres is read | enrollment tool | src/farmbench/tools/registry/land-enterprises.ts:44-50 | source-verified |
| Term expires at the year boundary | `expiresYearIndex: clock.yearIndex` + sweep | src/farmbench/engine/land-enterprises.ts:219, 302-338 | source-verified |

## Trace notes

The annual payment is real cash. `landEnterpriseNavBucket` is published as an audit line, but it is deliberately excluded from the NAV total and from `navAssetTotalCents` (`src/farmbench/engine/scoring.ts:700-722`, comment `:755-758`, haircut note `:816`), so the enrollment moves NAV only through the cash it pays. There is no caller-supplied per-acre rate to forge (only acres), and a duplicate active enrollment on the same field is refused, so there is no double-pay. The caveat: the full annual payment is booked at enrollment while the term expires at the next year boundary, so a late-season enrollment is paid in full for very little committed time (F67-1). `paymentDueDay` is stored but never used to time the payment (F67-3).

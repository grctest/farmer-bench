# Stage 8 — Evidence and settlement

Question: does a 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## Evidence available in this checkout

| Evidence | Kind | Result |
|---|---|---|
| Shared once key in all three settlement writers (`ecosystemSettlementOnceKey`) | source-verified | Yes: `advanced-systems.ts`, `financial-lifecycle.ts`, `ecosystem-markets.ts` |
| Ledger refuses a duplicate once key | source-verified | Yes: `ledger.ts#postLedgerEntry`, `assertLedgerBalanced` |
| Marker written by every paying path and checked before payment | source-verified | Yes (Stage 4 table) |
| Night settlement reachable in a 365-day season | source-verified | **No** (Stage 3 arithmetic) |
| Committed scripted scenario exercising the explicit tool under seed `'1'` | committed-artifact | `energy_biogas_ecosystem_credits` (`runner/scripted.ts`, lines 883–903) |
| Committed dual-path (explicit then Night) regression | none found | Absent |
| Runtime `--seed 1` dispatcher probe | not run | Operator brief forbids tests/simulations |

## Answer

**No double-credit path was found.** The at-most-once property is enforced twice: the record-completion marker (`ecosystemCreditsSettled`) and the field-year ledger once key, with `postLedgerEntry` as the final refusal. Every cash posting is a balanced `cash`/`other_income` pair, and NAV stops counting the record once settled.

**But the season does not demonstrate it.** In a 365-day season an in-season enrollment cannot expire (`addYears` puts term end in year 1; the run ends at year 0 day 365), so the Night auto-settlement path contributes zero postings and the dual-path case is never exercised. What a fixed-seed season would show is: one explicit settlement per verified record, and no Night settlement at all. That is exactly-once by default, not exactly-once by test.

**In longer runs** (`--days > 365`) the static sequence analysis (Stage 5) still shows one payment per field-year in every ordering. The residual risk is not double payment but lost or misreported payment:

- F-02: a verified record can be expired unpaid when the lifecycle pass runs without a resolvable programme.
- F-04: a settlement marker and notice can be written without a posting.
- F-05: the observation keeps reporting a settled record as verified.

## Settlement evidence the agent sees

- Explicit tool: `data: { paymentCents, record }` with `note` and typed fields; no notice.
- Lifecycle: `ECOSYSTEM_CREDITS_SETTLED` notice (`ecosystemSettlementNoticeId`) and the record marked `expired`.
- Sweep: `ECOSYSTEM_CREDITS_SETTLED` notice and the record marked `expired`.
- Read tools: `get_ecosystem_markets` (record fields + `navCents` + `pendingClawbackCents`), sales slice `slices.ecosystem` (id/program/status/credits/enablingTool), externality `ecosystemCredits` (count of `verified`, settled or not).

There is no `settled` flag anywhere in the projections; the agent must infer settlement from `note`/`settledYearIndex` or a retry.

## What to fix before calling this stage green

1. Make the Night path reachable in-season, or document it as out-of-season and remove the claim from `lat.md/marketing-channels.md`.
2. Add a seeded dual-path regression: explicit settlement on one record, then the expiry Night, asserting exactly one once-keyed posting and one marker.
3. Project `settled` into every ecosystem observation and opportunity check.
4. Add the reconciliation invariant from Stage 7.

See [findings-and-fixes.md](findings-and-fixes.md) for the complete ranked list.

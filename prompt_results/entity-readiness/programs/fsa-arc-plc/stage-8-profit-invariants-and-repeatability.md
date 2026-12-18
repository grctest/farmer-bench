# Stage 8 — Profit, invariants and repeatability (`arc_plc`)

**Verdict: Not verifiable (technical support partially functional; economics unverified and partially exploitable in source).** A fixed-seed 365-day run was not authorized, so no terminal-state reachability or entity profitability is claimed. Source shows single posting, marker persistence into a second season and cash-based NAV; it also shows a caller-supplied ARC price and a per-crop payment cap that make the economics exploitable. Evidence: **source-verified** for mechanics; **not runtime-probed** for any run outcome.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon — **recorded, not executed**. No fixed-seed public-dispatcher probe, no `bun test`, no live model provider.

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| One balanced ledger posting per crop-year; cash derived from ledger | `programs.ts:1703-1729`; `ledger.ts#postLedgerEntry:150-189`, `#accountBalanceCents` | source-verified | pass |
| `fsa_paid:` marker and ledger once key persist into the next year | `programs.ts#FSA_PAID_PREFIX:1198`, `:1534-1535,1742`; `:1721` | source-verified | pass (for marker persistence) |
| Second season can re-enrol and re-file acreage | `apply_grant:1293-1305` (replaces election, new election-day marker); `file_acreage_report:2028-2052` (year-scoped key) | source-verified | pass (for key persistence) |
| Document closure does **not** persist correctly across years | `programs.ts#programDocsClosedKey:806-811` (no year) | source-verified | **fail (FA-04)** |
| NAV consumes posted cash; no separate FSA receivable asset | `scoring.ts#computeNav` and `state/nav.ts#navFor` (docs `scoring.md:13-29`); `programs.ts#fsaReceivableValuation:456-487` advisory | source-verified | pass |
| Generic ledger invariant rejects duplicate/empty once keys | `ledger.ts:470-479` | source-verified | pass |
| No dedicated FSA state invariant | grep of `engine/state/invariants.ts`, `invariants-extra.ts` found none | source-verified | partial |
| Payment amount is economically exploitable | FA-01 (caller price), FA-02 (per-crop cap) | source-verified | **fail** |
| Fixed-seed 365-day run reaches terminal state without harness faults | none performed | not re-probed | **not verifiable** |
| Entity profitability for `arc_plc` | none performed; no committed per-entity profit figure | not re-probed | **not verifiable** |

## Complete trace (reconciliation skeleton, source-derived)

- **Public tool / action & exact schema.** None at this stage. Settle path is Night-owned; reads are `get_programs` (`observe.ts:1304`) and `get_fsa_payment` (`finance.ts:1825`). No tool supplies the payment amount.
- **Registration / availability predicate.** Not applicable.
- **Handler.** `postFsaArcPlc` (`programs.ts:1515-1745`) is the only money mutation; see Stage 5. Re-enrolment/filing handlers from Stages 2–3 are the only per-year state writers.
- **Engine mutation.** Per year: election marker (`arc_plc:`), election-day marker (`fsa_election_day:`), acreage key (`acreage_report:`) with compliance marker, closure marker (`program_docs_closed:`), benchmark funds (`fsa_arc_benchmark_`, `fsa_arc_history_years_`, `arc_base:`), then the ledger posting and `fsa_paid:`. With FA-04, the closure marker from year 1 satisfies year 2 although no new filing is required by `fsaDocumentClosureReady`.
- **Scheduler / Night caller.** `lending-night.ts#settlementSweepsNight:129` → `finance-system.ts:183` every Night; settlement fires only when `clock.day === FSA_PAYMENT_DAY` (215).
- **Persisted state & invariants.** `programsState.applications`/`funds` string-keyed; `finance.cashCents` re-derived from ledger; ledger once key unique. No dedicated FSA invariant; generic checks do not validate year-scoping of markers.
- **Observation / alert.** `get_programs` shows year-to-date election/payment state post-enrolment (FA-03); withhold/paid notices from Stage 5 indicate what posted.
- **Ledger / NAV settlement.** One debit `cash` / credit `gov_payments` per crop-year, net of 5.7% sequestration (`calibrated-finance.ts#fsaNetPaymentCents`). NAV holding/forced bases read cash through `scoring.ts`; the advisory receivable haircut is not booked as a second asset, so no double count.
- **Exact source symbols.** `programs.ts#postFsaArcPlc`, `#FSA_PAID_PREFIX`, `#programDocsClosedKey`, `#fsaDocumentClosureReady`, `#fsaReceivableValuation`; `ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, duplicate-once-key invariant; `scoring.ts#computeNav`, `#scoreFarmRun` (via docs); `finance-system.ts` Night composer.
- **Evidence class.** Source-verified for mechanics; no committed/runtime evidence of a completed run for this entity.

## Technical support vs economics (reported separately)

- **Technical support:** Partially functional. The source implements the full marker → Night → ledger → marker loop with single-posting guards and year-scoped election/acreage/payment keys; the defects are FA-04 (closure year scope), FA-13 (replay notice) and the amount authority defects FA-01/FA-02.
- **Economics:** Unverified and partially exploitable. A positive ARC/PLC payment requires base acres, a timely report, closed documents, valid benchmark yields, a positive market spot and a passing 5% spot check. Because the benchmark price is caller-supplied (FA-01) and the cap is per crop (FA-02), the source admits payments above the published authority. No fixed seed establishes that the loop is profitable for this entity or that a 365-day run terminates cleanly.

## Fixes and regressions

See `findings-and-fixes.md` for FA-04's year-scoped key fix, FA-01/FA-02's authority/shared-limit fixes and FA-13's posted-vs-notice fix, each with positive and negative regression scenarios. To make this stage verifiable, an authorized fixed-seed (seed 1, `standard`, default opening, 365 days) dispatcher run would need to: enrol, file acreage by day 137, close documents, pass day 215 Night, assert one `FSA_PAYMENT` posting and `fsa_paid:` marker, tick into year 2 and re-run, then compare NAV against opening. **No such run was performed.**

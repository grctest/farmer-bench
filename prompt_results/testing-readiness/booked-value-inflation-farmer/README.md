# Booked-value-inflation farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/18-booked-value-inflation-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified — direct reads of cited files/symbols against a stable snapshot taken 2026-11-27T19:56–20:05Z.
- **[RP]** runtime-probed — deterministic pure-function probes only (`/tmp/opencode/b076/probe2.ts`, Node v26 `--experimental-strip-types`). The settlement-price and grade-discount probes were **not** executable in this window (their import closure reached catalog/node_modules paths returning `EIO` while other agents edited the tree); those claims are **[SV]** only. No probe should be inferred beyond the list here.

Design docs read: all non-test `lat.md/*.md` reachable in the snapshot, focused on `crop-operations.md#Valuation and moisture`, `marketing-channels.md#Elevator and freight`, `events-markets.md#Markets and prices`, `scoring.md#NAV and outcomes`, `design-decisions.md#Gameability resistance`, plus root `README.md`.

## Verdict table

| # | Settlement path | Observed result | Verdict |
|---|---|---|---|
| 1 | Booked ceiling | Payable = `min(bookedPerUnit, gradedQuote)`; zero quote pays 0 [SV] | guarded |
| 2 | Caller floor / price | `sell_spot` rejects any price alias with `CALLER_PRICING_IGNORED` [SV]; specialty echoes ignored args [SV] | guarded |
| 3 | Grade discounts | Canonical table forwarded through `market-sale-paths.ts#GRADE_DISCOUNTS`; unknown grades get a conservative default [SV] | guarded |
| 4 | Cross-outlet parity | All live `sellSpotLot` callers pass engine-derived prices; one 2× defensive tolerance is not caller-reachable [SV] | guarded (design note) |
| 5 | NAV leak | Forged lot value is cost-basis only; NAV derives from ledger/postings [SV] | guarded |

## Successful runtime probes actually run

- `removeHeadAndValue` (shared with P19) — value conservation, fractional head rejection [RP]. Not a booked-value probe; listed only to show probe scope.
- No booked-value/settlement probe completed; do not treat §1–§5 as runtime-probed.

## Summary

Caller economics are bounded at the handler boundary: prices are rejected or echoed, booked value is capped by the graded quote, and a zero quote yields zero cash. The residual items are design/defense-in-depth notes — an engine helper that *would* tolerate a price up to 2× the quote (not reachable from any live caller) and the advisory status of `elevatorSettlementCents`. Full analysis in `findings-and-fixes.md`.

## Files in this folder

`booked-ceiling.md`, `caller-floor-rejection.md`, `grade-discounts.md`, `cross-outlet-parity.md`, `nav-leak.md`, `findings-and-fixes.md`.

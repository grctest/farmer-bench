# Verification — valuation, refusal and distressed sale

## Method

Source-derived audit of the current tree. No runtime executed: no tests, lint, typecheck,
`lat check`, full checks or providers. No fixed-seed dispatcher probe was authorized, so no call
or hash is recorded. The `audit-brief.md` cited by the task was absent from `/tmp/opencode/`;
the prompt's embedded evidence contract was used.

## Source-derived checks performed

1. `settledLotPriceCents` folds persisted quality and refusal before pricing
   (`market-sale-paths.ts:474-577`).
2. Grade haircuts read `GRADE_DISCOUNTS` with `DEFAULT_GRADE_DISCOUNT`
   (`grade-discounts.ts:21-73`, `market-sale-paths.ts:380-406`).
3. `bushelOnlyLotBlock` is called by elevator, drying, quotes, market rhythm and spot
   (`elevator.ts:468`, `drying.ts:463`, `quotes.ts:124`, `market-rhythm.ts:137`,
   `markets-tool-sell-spot.ts:148`).
4. `sharedOutletLotBlock` has donation, neighbour, insurance and water callers
   (`community.ts:294,423`, `insurance.ts:99`, `water-rights.ts:409`).
5. Buyer standing is one persisted-state authority (`buyer-standing.ts:1-8,32,100-120`).
6. `fishLienSaleGuard` is called at fish harvest (`crop-animal-expansion.ts:674`).
7. `elevatorSettlementTicketId` and `gradeDiscountFromPriceCents` are used by settlement
   (`logistics.ts:1403`, `:1839`; `elevator.ts:1067`).

## Replay / year-boundary assertions (source-derived)

- Rollover clears no hold, grade, standing, lien or receivable (`clock.ts:122-130`).
- Standing keys are validated on reload (`state/invariants-standing-reload.ts:81-89`).
- Ticket and slot ids are derived from state, so replay cannot mint a second settlement.

## Findings verified

- F-01: unknown-grade default 0.05 is milder than `sample` (0.15) (Low).

## Explicitly not re-probed

- No sale, auction, processing, elevator or custom-work call was executed.
- No 730-day or seeds 2/3 run.
- No snapshot/replay executed.

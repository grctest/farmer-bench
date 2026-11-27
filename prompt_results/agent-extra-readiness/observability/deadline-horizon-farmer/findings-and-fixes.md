# Findings and fixes — deadline-horizon farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` direct-observation day sweep. No dispatcher probe was run.

## F1 (High) — Duplicate `insurance:rma:dec10_cutoff` deadline id for most of the year
`src/farmbench/engine/observe-alerts.ts#namedDeadlines` line 520 pushes id `insurance:rma:dec10_cutoff` (kind `insurance_dec10_cutoff`); `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2947–2960 pushes the **same id** with kind `insurance_claim_cutoff`; the array is only sorted (line 2961), never deduplicated. `--seed 1` sweep: one entry at days 1/283, **two** entries at days 284/300/344/350 with identical `daysUntil` (60/44/0/−6).
**Fix:** delete the hardcoded block in `observe-views.ts` (lines 2947–2960) and rely on `namedDeadlines`, or give the hardcoded entry a distinct id (e.g. `insurance:rma:dec10_cutoff:always`) and add an id-based dedup step before the sort. Prefer the former: `namedDeadlines` already supplies the enabling tool `report_crop_loss`.

## F2 (Medium) — Hardcoded RMA entry is unfiltered, leaking a 343-day-out "deadline"
The block at `observe-views.ts#buildObservationTail` lines 2947–2960 has no `-7..60` window filter, so at `--seed 1`, day 1, the deadline slice reports `daysUntil: 343`. `lat.md/tools.md#Observations` describes a 60-day named horizon; this entry violates it and never clears after expiry (day 350: `daysUntil: -6`).
**Fix:** if F1 is resolved by deletion, this disappears automatically. Otherwise apply `daysUntilYearDay(...)` and the same `[-7, 60]` filter used for named deadlines, and drop the entry when `daysUntil < -7`.

## F3 (Low) — Lease notice/renewal deadlines name no enabling tool
`src/farmbench/engine/observe-alerts.ts#namedDeadlines` lines 574–590 calls `push` for `lease:<id>:notice` and `lease:<id>:renewal` without the optional `enablingTool` argument, while contract/option/RMA entries do supply one. An agent sees a lease notice date but no tool.
**Fix:** bind the published lease tool (e.g. `renew_lease` / `get_upcoming_obligations`, whichever is registered) through `validateRegisteredToolReference` in the `push` call, matching lines 422–434.

## F4 (Low) — Window constants diverge from prose
`upcomingObligationItems` defaults to 30 days (`obligations-night.ts` line 59) but live callers use 14 (`observe-views.ts#3040`), 60 (`observe-alerts.ts#608`) and 3 (`observe-views.ts#NEAR_TERM_DEADLINE_DAYS`, line 20). `lat.md/finance.md` line 43 only says "horizon-sorted payable wall", so this is not a doc lie, but the 3/14/30/60 spread is easy to misread.
**Fix:** name the horizons as exported constants in one module and have `buildObservationTail`, `namedDeadlines` and `get_upcoming_obligations` import them.

## What works
- `upcomingObligationItems` is live in four call chains (no dead helper).
- `namedDeadlines` covers contract, lease, insurance, certification, lender, option/futures and negotiation dates with validated enabling tools.
- `buildObservation` merges 3-day and 60-day horizons; the long RMA cutoff is visible 60 days out in the `--seed 1` sweep — the core foresight guarantee holds.

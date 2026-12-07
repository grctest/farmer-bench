# Stage 2 — Colostrum

Trace `give_colostrum` and `manage_livestock action=colostrum` aliases: herd
selection, litres/calves arguments, two-day window, reserve consumption,
fed/missed counts and survival effect.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | standalone `give_colostrum` (`foundation.ts:152`, handler 1090); `manage_livestock` followup (`registry-livestock-followups.ts:1539`) |
| Reachable | Pass (source) | Herd id + open window |
| Executed | Pass (source) | `giveColostrum` (`livestock-nutrition.ts:431`) |
| Effective | Pass (technical) | Reserve decreases, fed/missed increase; `colostrumMortalityInputs` feeds mortality (tick helpers 306; `livestock-tick.ts:1256`) |
| Observable/recoverable | Pass (source) | `windowOpen`, `reason` on refusal (`livestock-nutrition.ts:448-456`) |
| Settled/durable | **Partial** | No ledger entry, no replacer lot consumed (CN-D) |
| Repeatable/economical | Not re-probed | Survival economics not measured |

## Trace

- **Tool/schema.** `give_colostrum` args `herdId`, `litres`, `calves`,
  `litresPerCalf`; alias action on `manage_livestock`.
- **Registration/availability.** `foundation.ts:152` and followups `1539`; the
  `colostrum` action metadata is declared alongside.
- **Handler.** `giveColostrum` checks `windowOpen` (`COLOSTRUM_WINDOW_DAYS = 2`,
  `livestock-nutrition.ts:38,448`), caps calves to newborns, computes litres used,
  updates `reserveL`, `calvesFed`, `calvesMissed` (477-485).
- **Engine mutation.** Only `herd.colostrum` changes; inventory and ledger are
  untouched.
- **Scheduler/Night caller.** `colostrumMortalityInputs` consumed by the Night
  tick (`livestock-tick-helpers.ts:306`, `livestock-tick.ts:1256`).
- **Persisted state/invariants.** `HerdColostrumState`; `resetColostrumForYear`
  clears stale coverage on year rollover (`livestock-nutrition.ts:390`).
- **Observation/alert.** Status published by `herdStatus`.
- **Ledger/NAV.** **None** from feeding.
- **Source symbols.** `giveColostrum` (431), `colostrumStatus` (351),
  `colostrumMortalityInputs` (372), `recordHerdBirth` (407),
  `COLOSTRUM_WINDOW_DAYS` (38).
- **Evidence class.** source-verified.

## Finding

**CN-D (Medium, still open).** `giveColostrum` mutates reserve and fed counts but
posts no ledger entry and consumes no replacer lot. The survival intervention
has no cash trace, so its cost cannot be scored and an agent gets free mortality
reduction. Fix and regressions in
[findings-and-fixes.md](findings-and-fixes.md#cn-d).

Also note `giveColostrum` reports `allowed: true` even when `fedCalves == 0`
(all reserve exhausted, some calves missed) — the `allowed` flag means "the
action was accepted", not "a calf was fed". The handler surfaces `fedCalves`/
`missedCalves`, so this is a readability nuance, not a defect.

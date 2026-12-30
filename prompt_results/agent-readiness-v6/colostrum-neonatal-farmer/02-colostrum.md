# 02 — Colostrum

Trace `give_colostrum` and `manage_livestock action=colostrum` aliases from schema
to mortality.

Evidence class: **source-verified**; direct helper check on `colostrumStatus` and
`giveColostrum`. Committed test: `tests/unit/engine/v3-livestock-fixes.test.ts`
(fed vs missed mortality), `tests/unit/engine/enh-livestock-closure.test.ts:539`
(future birth stamp keeps window closed).

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | standalone `give_colostrum` (order 132, `domain:'livestock'`, `action:'colostrum'`, `phase:'*'`) **and** `manage_livestock` aliases `colostrum`, `give_colostrum`, `feed_colostrum` | `foundation.ts:192`, `registry-livestock-followups.ts:1623–1625` — source-verified; registry count = 1 each |
| Schema | generated closed schema; `{herd_id, calves, litres, litresPerCalf}` validates, unknown properties rejected | direct `validateToolArgs` check — **ok** |
| Reachable | `phase:'*'`; no `prerequisite`/`available` predicate (offered even with no herd) | `foundation.ts:1435` — source-verified |
| Executed | `foundation.invokeE2` (`:1254`) → `manageLivestock action:'colostrum'` → `colostrumFollowup` (`:943`) → `giveColostrum` (`livestock-nutrition.ts:465`) | source-verified |
| Effective | mutates `herd.colostrum.reserveL`, `calvesFed`, `calvesMissed`, `lastFed*`; `colostrumMortalityInputs` feeds `herdSufficiency` → `settleMortality` | source-verified |
| Observable | `get_herd_status.colostrum`, `COLOSTRUM_WINDOW_OPEN` alert, observation `colostrum` block (cattle-only, CN-J) | source-verified |
| Settled | **no ledger entry and no inventory consumption** (CN-D) | source-verified |
| Recoverable | `!windowOpen` → `VALIDATION_ERROR` with `reason` + status; window reopens per birth | source-verified |
| Repeatable | `resetColostrumForYear` on year rollover (tick `:1621`, `recordHerdBirth`) | source-verified |

## Trace

- **Handler input:** `litres` (optional, caps litres drawn),
  `calves` (default 1), `litresPerCalf` (default `COLOSTRUM_LITRES_PER_CALF = 2`);
  `herdId`/`herd_id` resolved by `manageLivestock`.
- **`giveColostrum`** (`livestock-nutrition.ts:465`):
  - `status.windowOpen` false → returns `allowed:false`,
    `reason:'no birth inside the colostrum window'`; handler returns
    `VALIDATION_ERROR` with the current status.
  - `requestedCalves = max(1, floor(calves ?? 1))`; if `newborns>0` clamped to
    `newborns`.
  - `capacityCalves = floor(min(reserve, litres ?? reserve) / litresPerCalf)`;
    `fedCalves = min(calves, capacityCalves)`; `missedCalves = calves - fedCalves`.
  - `litresUsed = min(reserve, fedCalves * litresPerCalf)`; reserve decremented;
    counters incremented; `lastFedYearIndex/lastFedDay` stamped when fed > 0.
  - No ledger entry, no inventory lot consumed (CN-D).
- **Reserve creation:** `recordHerdBirth` (`:441`) adds
  `reserveL = reserveL ?? 0` and `newborns += round(litres / 2)`.
  Callers pass `litter × 2` (parturition `registry-livestock-husbandry.ts:1568`,
  automatic calving `livestock-tick.ts:1887`) or `2` (assist_birth `:891`).
  `sameBirth` (same day) adds 0 newborns.
- **Window arithmetic (`colostrumStatus`, `:382`):**
  `ageDays = clockOrdinal(clock) − birthOrdinal`; `windowOpen = ageDays >= 0 &&
  ageDays <= COLOSTRUM_WINDOW_DAYS (2)` → **open for age days 0, 1, 2 (3 calendar
  days)**, closed at 3 (helper-confirmed). Negative age stays closed (future stamp).
- **Mortality caller:** `colostrumMortalityInputs` (`:406`) returns
  `neonatalCover = calvesFed/newborns` (clamped) and `newbornShare =
  newborns/head`; consumed at `livestock-tick-helpers.ts:328–330`
  (`neonatalMortality = newbornShare × (1 − cover) × 0.02`) → `settleMortality`
  `extraMortalityRate` → fractional `mortalityDebt` → head loss. A second
  `damDiseaseNeonatal` leg at `livestock-tick.ts:1293` scales the same uncovered
  share by active disease severity. The `dailyMortality` colostrum branch is never
  reached from the live caller because `settleMortality` does not pass
  `neonatalCover/newbornShare` (`livestock-tick-helpers.ts:444`) — the effect is
  still applied once through `extraMortalityRate`.
- **Persisted state / invariants:** `HerdColostrumState` (`herd-care-state.ts:47`)
  plus the module augmentation `newborns?: number` (`livestock-nutrition.ts:14`).
  `assertLivestock` bounds `reserveL >= 0` and `calvesFed/calvesMissed` as
  non-negative safe integers (`invariants-livestock.ts:291–308`); `newborns` is
  not validated (CN-M).
- **Recoverable paths:** repeated call after reserve exhausted returns `fed:0,
  missed:calves` with reason `no colostrum reserve available` (helper-confirmed).

## Outcome

The colostrum stage is **functional** in mechanics and drives real mortality; the
survival intervention has **no cash trace** (CN-D, Medium, still open), the window
is one day longer than the documented two days (CN-I), and `newborns` is not
guarded by invariants (CN-M).

Open findings: CN-D, CN-I, CN-M.

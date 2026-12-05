# Stage 2 — Colostrum

Verdict: **Partially functional** (source-verified). Feeding inside the 2-day
window mutates reserve/fed/missed and feeds Night neonatal mortality, but
dose/count integrity is caller-influenced and the intervention posts no ledger
entry and consumes no inventory lot (CN-D, still open).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `give_colostrum` (herdId, calves?, litres?, litresPerCalf?) → `manage_livestock action=colostrum` | foundation order 132, phase `*` (`foundationToolEntries:1228` maps every entry to `*`), action `colostrum` | `invokeE2` → `manageLivestock(action:'colostrum')` → followups | `giveColostrum` reserve/fed/missed; chain-audit duty `breed` | mortality read at Night (stage 6) | `herd.colostrum{reserveL,calvesFed,calvesMissed,newborns,lastFed*}` | result `colostrum: colostrumStatus(...)`; window alerts stage 1 | **none** | `tools/registry/foundation.ts:151-156,1076-1077`; `tools/livestock/registry-livestock-followups.ts:855-909` `colostrumFollowup`; `engine/livestock-nutrition.ts:431-499` `giveColostrum` | Partial — CN-D, CN-G1 |
| `manage_livestock` actions `colostrum`/`give_colostrum`/`feed_colostrum` | `livestockToolEntries` order 81, phase `M/A/E`, `available: livestock.length>0`, prerequisite `livestock` | same `colostrumFollowup` via followup table | same | same | same | same | **none** | `tools/livestock/livestock.ts:82-96`; `registry-livestock-followups.ts:1423-1425`; `registry-livestock.ts:207-209` (direct-chore set) | Partial |
| schema keys `litres`, `calves`, `litresPerCalf` | provider schema from generated fallback table (`input-schema-fallbacks.json`, minified 5-line file) merged with COMMON/V3/V6 TS lists in which these keys do **not** appear | handler reads all three (`followups:865-871`) | — | — | — | — | — | `tools/input-schema-fallbacks.ts:771-929,966-985` `fallbackArgKeysFor`; JSON unreadable via allowed grep (single-line record >64KiB) | Unverified admission — see verification.md |

## Trace

- Window/reserve: `recordHerdBirth` (`livestock-nutrition.ts:407-428`) banks
  `reserveL += litres` and `newborns += round(litres/2)` only when the birth
  day changes (`sameBirth` guard, lines 415-426). Callers pass exact multiples:
  tick `birthGain*2` (`livestock-tick.ts:1798-1804`), parturition `litter*2`
  (`registry-livestock-husbandry.ts:1508,1521`), assist `2` (line 872).
- `giveColostrum` (431-499): refuses outside window (`allowed:false` →
  handler `VALIDATION_ERROR` with full `colostrumStatus`, non-destructive);
  otherwise `fed = min(calves, floor(available/litresPerCalf))`,
  `missed = calves-fed`, reserve decremented, counts accumulated.
- **Dose integrity (CN-G1, Medium):** `litresPerCalf` is caller-supplied
  (handler forwards `input['litresPerCalf']`, followups:869-871) and floored at
  only `0.1` in engine (463-466) — one fifth of the published
  `COLOSTRUM_LITRES_PER_CALF = 2`. An agent can report full cover on
  0.1 L/calf. Provider-schema admission of the key is unverified (above), but
  engine+handler acceptance is source-verified.
- **Repeat-call overfeeding (CN-G1b, Medium):** per-call cap is
  `min(requested, newborns)` (459-462), **not** remaining unfed
  (`newborns - calvesFed`). Repeated `calves=newborns` calls each re-feed the
  same calves until reserve empties, inflating `calvesFed` past `newborns`
  (mortality cover is clamped to 1 in `colostrumMortalityInputs:381`, so the
  mortality leg is not minted, but counts/chain-audit `breed` duty flip) and
  re-counting `calvesMissed` for already-fed calves.
- **Same-day second birth (CN-G2, Low):** `sameBirth` adds reserve but not
  newborns (423-425), understating the denominator for a second litter the
  same day; `resetColostrumForYear` (390-404) resets counts on year rollover
  but retains stale `reserveL` in status until the next birth.
- Phase lock: standalone `give_colostrum` is phase `*`, but the dispatcher
  blocks non-read-only mutation in Night (`runner/dispatcher.ts:1207-1224`,
  `PHASE_NOT_ALLOWED`) and reflection admits read-only tools only
  (`dispatcher.ts:569-582`), so the `*` declaration does not create a
  Night/reflection mutation path (source-verified). Direct-chore overtime
  applies via `DIRECT_LIVESTOCK_CHORE_ACTIONS` (`registry-livestock.ts:207-209`,
  `recordDirectHerdChore` after the handler) — labour cost exists, cash
  product cost does not.
- **CN-D (Medium, still open):** `colostrumFollowup` writes only
  `recordChainAudit` + the herd patch (886-908). No `postLedgerEntry`, no
  inventory-lot consumption, reserve is minted free by `recordHerdBirth`.
  No cash trace for the survival intervention.

## Gates

Exposed: Partial (schema-key admission unverified for the minified table).
Reachable ✓. Executed ✓ (sync mutation; chain-audit duty). Effective:
Partial (cover clamped; mortality leg stage 6). Observable ✓ (status + alerts).
Settled: ✗ (CN-D). Repeatable: Partial (repeat-call count drift).

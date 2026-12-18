# Stage 5 - Outcome

- Status: **non-zero cash, NAV and standing; the season loop is capped mid-year**.
- Evidence: **runtime-probed** on seed 1 + **projected** from source constants. A full 365-day
  run was **not** executed: the operator forbids test-suite/compute-heavy runs, and a full-year
  replay on the realism grid is documented as impractically slow
  (`lat.md/testing.md#Golden runs`). The probe drives the real dispatcher on the real opening
  state and only moves the session clock by hand.
- Docs: `lat.md/community-welfare.md#Community standing`,
  `lat.md/scoring.md#NAV and outcomes`.

## Probe

`bun /tmp/opencode/agri-probe.ts` (opening state from `createRun({seed:'1'})`, clock set to day
150 morning; every mutation goes through `invokeTool`):

| Measure | Value |
|---|---|
| Opening cash / NAV / standing | 10,000,000c / 22,565,000c / 50 |
| One 60-head u-pick event (policy enrolled) | cash +91,800c, NAV +92,200c, standing +1 |
| Revenue / labour of that event | 102,600c / 10,800c |
| Owner hours recorded after 8 hosted hours | **0** |
| Same-day second event (20 heads) | `OK` (80 heads / 8h reached) |
| Third same-day event | `CAPACITY_EXCEEDED` |
| After 40 lifetime events | cash 10,155,291c, NAV 22,736,291c, standing 90, events 40 |
| 41st lifetime event | `RECORD_CAP_EXCEEDED` |

Outcome questions from the prompt:

- **Non-zero cash?** Yes: probe cash rises with every hosted event.
- **Non-zero NAV?** Yes: probe NAV +92,200c on one event (cash plus the standing bucket);
  after 40 small events NAV is 22,736,291c vs 22,565,000c opening.
- **Non-zero standing?** Yes: 50 -> 51 after one event, 90 after 40.
- **No repeat-day mint?** No duplicate settlement of one event was observed: each event is a
  distinct record with its own posted amounts, and the dispatcher's idempotency key blocks an
  identical call in the same round. There is no engine once-key, so the guarantee rests on
  dispatcher atomicity and on the head/owner-hour caps - a second same-day event is a second
  legitimate sale, not a replay.

## What works

The revenue is real: it moves cash, the `other_income` and `custom_work` accounts, the NAV
standing bucket and the neighbour's persisted standing. It is not a cosmetic notice.

## What is broken or missing for an AI agent

1. **The 40-event lifetime cap ends the season early.** `MAX_AGRITOURISM_EVENTS = 40`
   (`diversified-enterprises.ts:256`) is checked against the whole persisted event list
   (`:608-610`) and nothing ever removes an event: there is no aging, and
   `retire_enterprise` has no agritourism target (`diversification.ts:663-724`). At the
   allowed cadence (2 events/day) the cap hits after 20 in-season days; at 1 farm tour/day
   from the day-90 tour window the 40-event budget is exhausted on day 129 - before u-pick
   opens on day 150.
2. **The event id is array-length based.** `AGRI-${yearIndex}-${events.length + 1}` (`:655`)
   is unique only while the list only grows; any future retirement/pruning would reuse ids.
3. **No demand or weather variation across the year.** The same offering pays the same price
   on every in-season day, so a fixed seed does not change agritourism at all - `hostAgritourism`
   consumes no RNG. "Fixed-seed year" is therefore trivially reproducible, but there is no
   seasonal or stochastic signal to manage.
4. **Standing saturates.** 40 events raise standing by 40-80 points (probe: 90 after 40);
   once standing reaches 100 the private factor is pinned at 1.0 and further events have no
   social upside (and no downside - no noise/trespass complaints are generated).
5. **No end-to-end coverage.** Agritourism is absent from `SALES_MECHANIC_SCENARIOS`
   (`runner/scripted.ts:47-59`, consumed by `scripts/check-reference-year.ts:266,293`), from
   every lifecycle driver and persona, and from the reference-year artifact. Unit tests exist
   (`tests/unit/engine/diversified-enterprises.test.ts`), but the sales lens has no scripted
   full-loop regression, so none of the findings above would fail a gate.

## Fix

- Make the event cap per crop year (`events.filter(e => e.yearIndex === clock.yearIndex).length`),
  or age events out, and add `retire_enterprise` support for agritourism records.
- Derive event ids from a persisted high-water sequence (as `allocateWorkOrderId` and
  `nextDiversifiedAssetId` already do) instead of array length.
- Add a demand/weather factor and a venue prerequisite (see stage 3), and add noise/complaint
  risk so standing is a two-sided relationship.
- Add an `agritourism` sales-mechanic scenario to `SALES_MECHANIC_SCENARIOS` plus a persona
  probe, so the season loop is exercised end to end by the reference-year check.

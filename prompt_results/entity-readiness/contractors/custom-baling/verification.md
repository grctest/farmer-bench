# Verification - custom baling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.baling = 1400`, `PEAK_WEEK.baling = 24`, `BASE_POOL_CREW_DAYS.baling = 30`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: recorded-only set (618), `baling: 'bale_straw'` enabling tool (778), `nextEnablingTool` exposure (684), single ledger posting (~1085).
- The forage/baling quality systems are separate from the hire (shared with the hay/forage audit).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe, no test
runner, no `lat` CLI). Fixed setup for any runtime claim: seed 42, current
ruleset, "standard diversified farm", 365 days; runtime not re-probed.

- **Re-verified:** `contractor-capacity.ts` in full (`BASE_RATE_CENTS.baling`
  1400 at 65, `PEAK_WEEK.baling` 24 at 78, `SEASON_SPREAD_WEEKS` 3 at 86,
  `BASE_POOL_CREW_DAYS.baling` 30 at 94, 25% at 102, 0.8 + score/250 at
  499-514); `hire-contractor.ts` in full (recorded-only set 60-64; eight-week
  horizon 493-528; booked settle 664-697; immediate path 699-1188; single
  ledger posting 1085-1097; +2 standing 1136-1150); `machinery.ts:450-501,
  657-658, 1918-1948, 1952-2002` (market readout, cancel tool); `coop-system.ts:555-636,
  780-878, 1150-1278` (forfeiture, Night booking settlement).
- **Corrected stage claims:** `nextEnablingTool` is `haul_load`
  (`hire-contractor.ts:684,1163-1165`), not `bale_straw`; the booking horizon
  is eight weeks (`:493-528`), not nine.
- **Prompt caveat BA-01 (immediate baling creates real feed):** not
  reproduced. The immediate bale branch has no completion call
  (`hire-contractor.ts:1044-1084` covers only tiling and till; the forage
  authority `forage.ts#applyForageWorkOrderCompletion` is reached only for
  `effectData.kind === 'forage_field'`, `crop-operations.ts:1578-1592`). The
  appended `bale_straw` order is already `complete` and is not in the
  scheduler's progressed set, so no `applyFieldOperationCompletion` runs for
  it. If BA-01 depended on a runtime-only path, it stays unproven rather than
  confirmed; the recorded-only label matches current source.
- **Could not verify:** runtime dispatch, reputation deltas, and any economic
  outcome. No probe authorized.
- **Queries used:** `grep` for `bale_straw`, `grep` for
  `applyFieldOperationCompletion(`, `grep` for
  `contractor_booking|baling|applyForageWorkOrderCompletion` in
  `coop-system.ts`, `grep` for `boundMachineIds|boundOperatorIds`, and direct
  reads of the files above.
- **Evidence summary:** source-verified for every statement above;
  committed-artifact none; runtime-probed none; historical only the prompt
  implementation notes, re-checked rather than trusted.


# Findings and fixes - heat, milk, cold chain (re-audit)

Severity-ranked. Evidence is labelled **source-verified** (read in `src/`) or
**committed-artifact** (read in a committed file). **No runtime probe was run
in this re-audit**: no tests, no check chain, no 365-day season. Counts: 0
Critical, 2 High, 6 Medium, 8 Low.

## Resolved since the previous audit

- **WARM_TANK dead code - Resolved** (source-verified). The WARM_TANK branch
  of `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` (lines 693-712)
  is now reached from the Night herd tick
  (`src/farmbench/engine/livestock-tick.ts` lines 608-625) and from the
  observation alert layer (`src/farmbench/engine/observe-alerts.ts` lines
  1854-1880), and is pinned by
  `tests/unit/engine/livestock-tank-gate.test.ts` lines 133-143.
- **Alert enabling tool - Resolved, with weak hints** (source-verified). The
  dairy tank alert carries `manage_dairy action:cool_tank`
  (`observe-alerts.ts` line 1821), the dump alert carries `manage_dairy`
  (line 1878) and the Night emergency notice carries
  `resolve_night_emergency` (`src/farmbench/engine/labor-system.ts` line 511).
  `finalizeAlert` validates every hint (`observe-alerts.ts` lines 4652-4672).
  The dump hint is still generic rather than action-specific.
- **Cold-chain counterfactual - Partially resolved** (source-verified +
  committed-artifact). A `heat-milk-cold-chain-farmer` lane now exists
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 910-917)
  and its committed delta is 80,000 c, exactly the lot-value difference it
  patches - it is a valuation proxy, not a cold-chain probe, and is not marked
  `proxy: true`. The sibling `18-milk-components-scc-farmer` lane still
  settles a corn lot (see M6).

## Previous findings disposition

| Previous | Current status | Where |
|---|---|---|
| H1 - one cooler failure books milk loss on several unreconciled legs | **Still present** (expanded) | H1 below |
| M1 - no action can end an active cooler-failure event | **Still present** | M1 below |
| M2 - two warm-tank curves with unclear application | **Partially resolved** | M2 below |
| L1 - daily tMax reused as ambient for every tick | **Still present** | L1 below |
| L2 - dump notice lacks the cents lost | **Still present** | L2 below |

## High

### H1. The night-emergency cooler path fabricates and multiplies the dump loss, and wipes every dairy herd's milk

- Evidence (source-verified):
  - `src/farmbench/engine/labour-management.ts#resolveNightEmergency` line
    288 still defaults `productLostUnits` to `1` for `cooler_failure`
    regardless of how much milk is held.
  - `src/farmbench/tools/registry/labor.ts` `resolve_night_emergency`
    (lines 1777-1819) loops over **every** dairy herd, posts
    `dumpedMilkLossCents({productUnits: outcome.productLostUnits, ...})` per
    herd with **no once-key** (lines 1792-1808), then sets `productUnits: 0`
    on **every** dairy herd (lines 1810-1818). The `herdId` argument is read
    (lines 1632-1633) but ignored in this branch.
  - The notice id `NOTICE-EMERGENCY-${yearIndex}-${day}-${emergency}`
    (lines 1680, 1719) omits the phase, so a second call in another
    phase/round duplicates a notice id; notice ids are asserted unique at the
    Night close (`src/farmbench/engine/state/invariants.ts` lines 1394-1397).
  - The existing test pins the behaviour:
    `tests/unit/engine/labour-verification-apiary.test.ts` lines 397-431 - a
    herd holding 50 units ends at 0 while only one unit is priced.
- Impact: with nothing in the tank it books a loss anyway; with a full tank it
  removes everything and books one unit; with several herds or repeated calls
  it books several times; it can also turn a repeat call into an invariant
  failure. The agent cannot trust the cost of a cooler failure.
- Fix: delete the `?? 1` default and require the real held units; scope the
  effect to `herdId`; post one once-keyed entry per event (for example
  `night-emergency:cooler_failure:${herdId}:${eventId}`); make the Night tank
  dump the single loss authority and have this tool report that loss instead
  of posting its own; include the phase in notice ids; add a reconciliation
  test (held units in = units removed = cents booked).

### H2. The Night on-call reserve is notice-only and unbacked

- Evidence (source-verified):
  - `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies`
    (lines 464-517) runs on the Night pass. When an emergency is covered it
    writes `labourReserve.bondCents = outcome.bondAfterCents` (lines
    494-499) and appends a notice - it posts **no** wage ledger entry. When
    uncovered it applies **no** product or stock loss; the loss fields on
    `NightEmergencyOutcome` are discarded.
  - `set_labour_reserve` (`src/farmbench/tools/registry/labor.ts` lines
    1521-1586) only records the bond after checking it against current cash;
    the cash is never moved or held, so the bond can be spent later and the
    reserve still "covers".
- Impact: the agent pays to set a reserve that neither protects the milk nor
  settles the overtime; the reserve is a notice plus a number that can be
  double-spent.
- Fix: post the overtime wage (`labor` debit / `cash` credit) on the covered
  branch and apply the actual product loss through the tank authority on the
  uncovered branch; escrow the bond (or re-check cash) at draw time; key each
  emergency outcome once per event.

## Medium

### M1. No action ends an active cooler-failure event, and the dairy readouts ignore it

- Evidence (source-verified): `cooler_failure` is a catalog hazard with
  `duration_ticks: 2` and `annual_probability: 0.25`
  (`src/farmbench/catalog/data/events/events.json` lines 113-120), read by
  `isEventActive` (`src/farmbench/engine/events.ts` lines 457-468). Events are
  only appended (`events.ts` lines 397, 1033); no code removes or shortens
  one. None of the `manage_dairy` actions touch `state.events`
  (`src/farmbench/tools/registry/animal-care.ts` lines 1965-2357), and
  `service_cooler` writes only the cooler seam (lines 2061-2087). While the
  event is active `nextTankTempC` disables removal entirely
  (`dairy-operations.ts` lines 235-242), so servicing during the event does
  not change the tank's behaviour (its capacity only matters once the event
  expires). The readouts (`coolerWorking`, `holdsTarget`) come from the
  seam (`observe-views.ts` line 4254; `foundation.ts` line 672;
  `animal-care.ts` lines 1961-1964, 2312), which the event does not change.
- Impact: paid mitigation cannot stop the failure, and the desk says the
  cooler works while the tick ignores it.
- Fix: a completed cooler service (or `cool_tank`) clears or downgrades the
  `cooler_failure` event and emits a notice; publish active-event state in
  `get_dairy_status`, `get_herd_status` and the dairy desk.

### M2. Warm-tank outcome has three unreconciled authorities, and the graded sale curves are unreachable

- Evidence (source-verified):
  - The sale refuses any tank above 4 C in `milkAndBlock`
    (`src/farmbench/tools/livestock/registry-livestock-sales.ts` lines
    1008-1043), so the later `tankDumpShare` haircut (line 1267) and
    `milkSpoilageShare` haircut (lines 1284-1288) can never be non-zero.
  - `milkOutletBlock`'s `payableMultiplier`
    (`src/farmbench/engine/dairy-operations.ts` lines 962-976) is returned but
    read by no caller (grep: only declarations).
  - `get_herd_status` publishes a binary
    `dumpShare: (herd.tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0`
    (`foundation.ts` lines 674-677), disagreeing with the graded engine share
    (`dairy-operations.ts#tankDumpShare` lines 635-648) shown by
    `get_dairy_status`.
  - Below 9 C the graded share only scales **new** production
    (`livestock-tick-helpers.ts` lines 534, 550); held milk is untouched
    (`livestock-tick.ts` line 1811 removes only at share >= 1).
- Impact: heat quality is effectively all-or-nothing, two readouts disagree
  about the same tank, and an agent cannot price a warm-tank decision.
- Fix: pick one authority. Apply the graded share to held units and to
  settlement value, book that loss once, make `get_herd_status` call
  `tankDumpShare`, and either consume `payableMultiplier` or delete it.

### M3. A warm herd's tank is averaged away by head-weighting at the sale gate and in observation

- Evidence (source-verified):
  - `headWeightedTankTempC` (`dairy-operations.ts` lines 488-505) averages by
    head, and the sale gates and prices on `bulkTankObservation(welfareHerds)`
    over **all** dairy herds (`registry-livestock-sales.ts` line 938), not on
    the herd that produced the lot.
  - The same average is copied onto every herd in the observation
    (`observe.ts` lines 346-356, 597-606), the herd detail view and the dairy
    desk (`observe-views.ts` lines 4092, 4256, 4304, 5346, 5364).
  - `lat.md/livestock-systems.md#Herd-state settlement` claims this is "the
    unclamped head-weighted temperature ... so a warm tank reaches the
    TEMPERATURE block ... instead of an averaged-away pass" - averaging is
    exactly what can still hide one warm herd (e.g. one 1-head herd at 9 C
    beside 39 cool head averages 3.15 C and passes).
- Impact: with more than one dairy herd, unsafe milk can be sold and the
  per-herd readouts cannot show which tank is warm.
- Fix: gate and price each lot on its origin herd's tank (or the worst dairy
  herd's tank), and publish each herd's own `tankTempC`/`dumpShare`.

### M4. Heat-dome tMax uplift never reaches the livestock or tank ambient

- Evidence (source-verified): `weatherForRunDay` adds the active heat dome's
  `tMaxUpliftC` only when `events` and `tick` are supplied
  (`src/farmbench/engine/weather.ts` lines 2098-2121). The agronomy tick
  supplies them (`agronomy.ts` lines 1267-1274); the livestock tick does not
  (`livestock.ts` lines 426-431) and `get_dairy_status` does not
  (`animal-care.ts` lines 1955-1960).
- Impact: the most extreme heat in the game is understated for the tank and
  for the cooler-sizing readout.
- Fix: pass `state.events` and `context.completedClock.ticks` on the
  livestock and dairy weather reads.

### M5. The WARM_TANK/COOLER_FAILURE notice claims a dump that does not happen below 9 C

- Evidence (source-verified): `tankDumpNotice` emits "milk partly dumped" at
  any share > 0 (`dairy-operations.ts` lines 693-712), but held milk is
  removed only when the share reaches 1 (`livestock-tick.ts` line 1811), and
  a partial share only scales new production
  (`livestock-tick-helpers.ts` lines 534, 550). A 6 C tank at Night posts the
  notice, no loss and no unit removal.
- Impact: the agent is told milk was dumped and reads a wrong loss.
- Fix: either remove the graded share from held units and book the loss, or
  reword the notice to state the production haircut only.

### M6. The milk counterfactual lanes do not exercise the cold chain

- Evidence (source-verified + committed-artifact):
  - `heat-milk-cold-chain-farmer` is a `lotLens` on a milk lot with a value
    patch and no settlement steps
    (`lifecycle-drivers-environmental.ts` lines 910-917); `lotLens` does not
    set `proxy`, and the committed delta is exactly 80,000 c - the lot-value
    difference (`docs/reference/scripted-year-baseline.json`,
    `lensCounterfactuals` row `heat-milk-cold-chain-farmer`).
  - `saleLens` (`lifecycle-drivers-environmental.ts` lines 668-716) builds its
    base lot with `lotTransform(saleLot)` where `saleLot` hardcodes
    `productId: 'corn'`; for any other product the outer transform filters
    out the inner `CF-LOT` and appends the corn lot (`lotTransform` lines
    372-391). `18-milk-components-scc-farmer` therefore settles corn, and its
    committed delta is 55,910 c.
- Impact: the published `pass: true` rows are not evidence that the cold
  chain changes NAV.
- Fix: mark these lanes `proxy: true` until they have real steps, and fix
  `saleLens` to keep the requested product and price it through that
  product's settlement path; add a dairy lane with real steps
  (`manage_dairy bind_tank/service_cooler/cool_tank`, a warm-tank sale).

## Low

### L1. The daily tMax is reused as ambient at every phase

- Evidence (source-verified): `dairyTankTick({..., ambientC: runWx.tMaxC})` at
  all four phases (`livestock-tick.ts` line 1550).
- Fix: phase-aware ambient (e.g. tMax in the afternoon, tMin at Night).

### L2. The dump notice omits the cents lost

- Evidence (source-verified): `tankDumpNotice` messages carry only the
  temperature (`dairy-operations.ts` lines 693-712), though
  `dumpedMilkLossCents` already computes the value (lines 1356-1383).
- Fix: include the computed loss in the notice data and message.

### L3. `manage_dairy` advertises `tankTempC` but silently ignores it

- Evidence (source-verified): `tankTempC` is declared for `manage_dairy` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (per-tool key table,
  persisted in `input-schema-fallbacks.json`), but the handler never reads it
  from `input` (`animal-care.ts` lines 1928-2361) and does not echo it as
  `ignoredArgs`, contrary to the ignored-argument policy in
  `lat.md/tool-domains.md#Ignored argument policy`.
- Fix: echo it in `ignoredArgs` (it cannot override state) or remove it from
  the tool's key table.

### L4. The bulk-tank capacity gate checks only existing occupancy, and overflow is silently discarded

- Evidence (source-verified): `registry-livestock.ts` line 1567 refuses only
  when `usedL > tank.milkCapacityL`; the incoming draw (`requiredL`) is
  reported but not added, so a collect can overfill. The herd tick then clamps
  each herd separately to the full tank capacity with no notice or loss
  (`livestock-tick.ts` lines 582-590), so several herds can each hold a full
  tank. Unbound herds are uncapped and get a free working cooler
  (`dairy-operations.ts#coolerForHerd` lines 457-480; clamp gated on a
  bound tank at `livestock-tick.ts` line 1674;
  `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` lines
  293-298).
- Fix: compare `usedL + requiredL` against capacity, enforce one farm-wide
  occupancy, and publish an overflow notice or loss instead of dropping milk.

### L5. `cool_tank` charges even when the tank is already at target

- Evidence (source-verified): `animal-care.ts` lines 2010-2042 checks only
  cash, then pays 900 cents and writes 3 C; there is no precondition on the
  current temperature or cooler state.
- Fix: refuse when the tank is already at/below target (or the cooler holds),
  and let the action clear the failure event.

### L6. `get_dairy_status.holdsTarget` is computed at the current tank temperature

- Evidence (source-verified): `requiredCoolerCapacityCPerTick(ambientC,
  tankTempC)` uses the current (possibly warm) tank temperature
  (`animal-care.ts` lines 1961-1964, 2312), but the passive gain to hold the
  3 C target is higher. A warm tank therefore reports a lower requirement and
  can show `holdsTarget: true` for a cooler that will not hold once cooled.
- Fix: report the requirement at the target (and optionally the current one),
  and compare installed capacity with the target-hold requirement.

### L7. Warm-milk collect destroys the bucket with no notice or loss posting

- Evidence (source-verified): `registry-livestock.ts` lines 1690-1737
  decrement `productUnits` and return `COOLER_FAILURE` with `dumpedUnits`,
  without a notice or ledger entry, while the Night tank path books a loss for
  the same event (`livestock-tick.ts` lines 627-654).
- Fix: route every dump through one authority with one notice and one loss
  entry.

### L8. Cold ambient pins the tank below the target

- Evidence (source-verified): `nextTankTempC` clamps to
  `Math.min(ambient, ...)` (`dairy-operations.ts` lines 243-246), so a winter
  day at 0 C drives a working-cooler tank to 0 C; no milk-freezing quality
  effect exists.
- Fix: floor at `TANK_TEMP_TARGET_C` when the cooler is working, or model
  freezing.

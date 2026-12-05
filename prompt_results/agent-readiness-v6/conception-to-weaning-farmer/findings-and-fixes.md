# Findings and fixes — conception-to-weaning (90)

Ranked Critical → High → Medium → Low. No Critical. SV = source-verified.

## C-01 (High; prompt C-01, still open) — `mortalityCheck` is a caller-less compatibility shim cited as the mortality engine

**Evidence (SV).** Definition self-labels: "Compatibility shim: the live tick
settles mortality via dailyMortality(headLost)" (`livestock.ts:175-185`).
Grep over `src/**` for `mortalityCheck`: only the definition and a
superseded-stub comment (`livestock-tick.ts:3`). Live path:
`dailyMortality` (`livestock-reserves.ts:196`) called from
`livestock-tick-helpers.ts:426`; neonatal cover via
`colostrumMortalityInputs` (`livestock-tick.ts:1244`). No live failure —
ranked High per prompt because the advertised/named engine is dead and
misdirects every future audit of neonatal mortality.

**Exact fix.** Delete `mortalityCheck` (and, if unused elsewhere,
`LivestockGroupExtended`/`updateLivestockExtended` in the same shim block)
from `src/farmbench/engine/livestock.ts`, remove its re-export from the
public engine barrel if present, and update the `livestock-tick.ts:1-5`
header comment to name `dailyMortality`/`colostrumMortalityInputs` as the
sole mortality authorities.

**Proposed regressions.**
- Positive: tick still settles integer overnight head loss and neonatal
  colostrum-cover mortality (existing tick tests, operator-run).
- Negative: grep `mortalityCheck` in `src/` returns zero hits; importing it
  fails typecheck.

## C-02 — prompt C-02 residual is C-06 below (not re-reported)

`calvingDue.dueDay` + `forecastOnly` confirmed published
(`observe-views.ts:2521-2540`); scheduled-row cleanup confirmed
(`livestock.ts:686-698`). Not ranked as open.

## C-03 (Medium) — Fresh cattle conception→weaning cannot complete in a 365-day horizon

**Evidence (source-derived arithmetic, SV constants).**
`BREEDING_WINDOWS.cow.gestationDays=283` + `WEAN_MIN_AGE_DAYS` beef/dairy
180 (`livestock-growth.ts:230-236`) = 463 days minimum breed→wean. Earliest
breed (day 1) weans day 464. Sheep 147+90=237 and swine 114+21=135 fit;
cattle second cycle is further out. Not a code defect per se — a horizon/
persona mismatch that makes Stage 6/7 for cattle unattainable from an open
herd, and currently undisclosed in-tool (agent discovers it only by failing
to wean).

**Exact fix.** In `engine/observe-views.ts` herd view (beside `calvingDue`)
publish `weanEarliest: {ordinal, day, yearIndex, withinHorizon}` derived as
birth-ordinal + `WEAN_MIN_AGE_DAYS[species]`, and in
`tools/livestock/registry-livestock-followups.ts#weanFollowup` rejection data
include the same earliest-ordinal + enabling guidance (wait / sell as feeder
via gated live sale). Document the cattle case in `lat.md/livestock-systems.md`
Advanced reproduction/Growth sections.

**Proposed regressions.**
- Positive (arithmetic): breed beef herd day 1 (seed 1 proposal) →
  `calvingDue` day 284, `weanEarliest` day 464, `withinHorizon=false`.
- Negative: sheep breed day 1 → weanEarliest day 238, `withinHorizon=true`;
  wean attempt before eligibility returns reason + earliest ordinal, no state change.

## C-04 (Medium) — Night birth movement rows record post-calving total head, not litter size

**Evidence (SV).** Tick: `appendHerdMovement(..., {kind:'birth', head:
gestation.head ?? 1})` (`livestock-tick.ts:1815-1822`) where `gestation.head`
is total herd head after calving (`livestock-breeding.ts:309`). Assisted
birth uses `head:1` (`registry-livestock-husbandry.ts:884-890`); manual
parturition uses `head: litter` (`:1524-1531`). A 41-head post-calving herd
records 41 "births" for a single calf — movement-ledger corruption (cap
256 fills ~6× faster; birth audits/standstill proofs reading movements are
misled). Head/value seams themselves are correct (birthGain stack,
`livestock-tick.ts:786-789`), so NAV is unaffected.

**Exact fix.** In `src/farmbench/engine/livestock-tick.ts:1817` change
`head: gestation.head ?? 1` to `head: Math.max(0, birthGain)` (the variable
already computed at `:786-789` and used for detail gain at `:1825`).

**Proposed regressions.**
- Positive: 40-head herd calves 1 (seeded) → exactly one birth movement,
  `head=1`; herd head 41.
- Negative: dystocia calf-lost night → no birth row, one death row `head=1`
  (existing branch), head unchanged.

## C-05 (Medium) — `send_to_processing` picks first species match; multi-herd farms cannot select the herd

**Evidence (SV).** Handler finds `findIndex(herd => speciesId===species &&
head>=headCount)` (`markets.ts:1230-1240`), validates integer head
(`:1204-1211`), then gates that herd (`:1248`). With ≥2 same-species herds,
a gated first herd blocks processing of a clean second herd, and a clean
first herd silently ships instead of the intended (e.g. heavier) herd.
Other outlets accept herd identity (`sell` by herd, depth by herd/animalIds).

**Exact fix.** In `src/farmbench/tools/registry/markets.ts#send_to_processing`
invoke: accept optional `herdId` (validate species/head against it, refuse
`UNKNOWN_HERD`/`INSUFFICIENT_INVENTORY` on mismatch); when omitted, iterate
candidate herds of the species and use the first that passes
`livestockSaleGate`, returning the chosen `herdId` in success data.

**Proposed regressions.**
- Positive: two beef herds, first quarantined, second clean, no `herdId` →
  second processes, receipt carries second herdId.
- Negative: `herdId` of a broiler herd with `species:'beef_cow_calf'` →
  validation refusal, no slot/head movement.

## C-06 (Low; C-02 residual) — Scheduled-parturition cleanup and due lookup match herds by species, first hit

**Evidence (SV).** Cleanup: `livestock.find(c => c.speciesId === item.productId)`
(`livestock.ts:694-697`) decides row retention by the first same-species
herd's bred status. Due view: `state.scheduled.find(item.kind==='parturition'
&& item.id.startsWith('BREED-'+herd.id+'-'))` (`observe-views.ts:2522-2526`)
is herd-scoped (good) but first-match — safe only because cleanup removes
due rows for open herds; with C-05-style multi-herd ambiguity the cleanup
can retain/drop the wrong row.

**Exact fix.** Stamp `herdId` on the parturition scheduled item at breed time
(`registry-livestock-husbandry.ts:553-565`, alongside `productId`), and match
by `item.herdId === herd.id` in both `livestock.ts:688-698` cleanup and
`observe-views.ts:2522-2526` (fall back to id-prefix for legacy rows).

**Proposed regressions.**
- Positive: two beef herds, one bred due today, one open → only the bred
  herd's row retained/published.
- Negative: legacy row without `herdId` still resolves by prefix (back-compat),
  no throw.

## Economic verdict (separate)

Not verifiable source-only. All levers are priced, but seeded draws
(conception, gestation loss, dystocia, neonatal mortality) cannot be
aggregated from source into a NAV claim, and cattle cannot complete the
chain in-horizon from a fresh breeding (C-03). No profitability claim made.

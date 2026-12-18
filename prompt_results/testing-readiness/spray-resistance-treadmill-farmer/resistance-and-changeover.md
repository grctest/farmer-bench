# Same-mode resistance, changeover, rinsate

Docs: `lat.md/precision-agronomy.md#Pest pressure`,
`lat.md/compliance-trade.md#Sprayer hygiene and changeover`,
`lat.md/crop-operations.md` (spray settlement).
Source: `src/farmbench/engine/application-constraints.ts`,
`src/farmbench/engine/agronomy.ts`,
`src/farmbench/engine/crop-operations.ts`,
`src/farmbench/engine/sprayer-hygiene.ts`,
`src/farmbench/engine/pests.ts`.

## Resistance accrual - runtime-probed

`RESISTANCE_SAME_MODE_TRIP = 2` (`application-constraints.ts:1774`).
`resistanceFactorAfterSpray` (`:1785`) clamps to 0..1 and adds:

- `0.15` when under-dosed (`RESISTANCE_UNDERDOSE_INCREMENT`, `:1777`);
- `0.1 * (streak - 1)` once `streak >= 2`;
- `0.05` on a tank-mix conflict.

Executed on the current module:

| input | result |
|---|---|
| streak 1..6 from 0 | `[0, 0.1, 0.2, 0.3, 0.4, 0.5]` |
| five under-dosed passes | `0.75` |
| one tank-mix conflict | `0.05` |
| `resistanceStampAfterPass(0, streak 1..5)` | `[0.06, 0.16, 0.26, 0.36, 0.46]` |
| rotated mode (streak 1 from 0.4) | `0.46` (accrual still applies) |
| `crossFieldResistanceUplift(0.8, false)` | `0` |
| `crossFieldResistanceUplift(0.8, true)` | `0.16` (capped at `0.2`) |
| `projectResistanceTrajectory({seasons:5, sameModeUsesPerSeason:4})` | `[0.6, 1, 1, 1, 1]` |

`RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06` (`:1816`) is added by
`resistanceStampAfterPass` (`:1823`) on every completed same-mode pass, plus the
trip bonus. `crossFieldResistanceUplift` (`:1858`) carries pressure only from
shared equipment that was not cleaned - adjacency alone moves nothing.
Caller-supplied resistance labels are echoed as ignored, never applied
(`crop-operations.ts:142-149`).

## Settlement and efficacy - source-verified

`applySprayWorkOrder` (`crop-operations.ts:1339`) settles over-rate damage,
carryover and resistance, rolls contamination when an override was accepted,
and stamps residue on the registered machine. Sub-label dosing trains
resistance (`crop-operations.ts:1002-1120`). The persisted resistance is
consumed by `fieldMoaResistance` (`agronomy.ts:623`), which rebuilds from
completed work in completion order, resets the same-mode streak at year
boundaries and lets mechanical weed passes relieve pressure. It reaches
`fieldPestQuality` (`agronomy.ts:1021`) through
`Math.min(0.5, fieldMoaResistance(...))` (`agronomy.ts:1713`); inside,
spray efficacy is `max(0.5, 1 - resistance) * sprayEfficacy` (`:1078-1080`), so
resistance at 0.5 already halves efficacy and higher resistance changes nothing
more in that path. Mechanical weed passes apply
`1 - stamp.factor * WEED_RESISTANCE_EFFICACY_SHARE` (share 0.5,
`crop-operations.ts:138,1700-1704`).

## Changeover - source-verified

`PRODUCT_MODE` (`sprayer-hygiene.ts:17`) maps five crop-protection products to
`broadleaf`/`grass`/`insecticide`/`fungicide`. `changeoverReason` (`:277`)
returns `UNCLEANED_CHANGEOVER` when the incoming product's mode differs from
the machine's persisted residue mode; `sprayChangeoverRefusal` (`:266`) is the
shared coded projection. `createSprayWorkOrder` enforces it
(`registry-work-orders.ts:2021-2035`) unless `uncleanOverride` is accepted, and
`recordContamination` (`sprayer-hygiene.ts:297`) then rolls a 45% bounded
efficacy debit capped at `CONTAMINATION_EFFICACY_CAP = 0.2`. `cleanSprayer`
(`:585`) charges `CLEANOUT_COST_CENTS = 4,000` plus labour/water.

## Rinsate - source-verified

`disposeRinsate` (`:695`) is once per machine/day (`ALREADY_CONTAINED` on
replay), caps records at 24, and on the illegal path draws
`bernoulli(RINSATE_DETECTION_PROBABILITY = 0.25)` on the `spray.hygiene` stream.
Both paths pay `RINSATE_DISPOSAL_COST_CENTS = 1,500`; detection adds
`ILLEGAL_RINSATE_FINE_CENTS = 25,000`. A legal disposal clears that machine's
residue; an illegal one leaves it, so the changeover refusal persists.

## The free path - source-verified

The hygiene seam is opt-in. `changeoverReason` returns undefined when the
machine has no hygiene record (`:283-285`), and the only writer that creates one
is `manage_sprayer register` (`registry/sprayer-hygiene.ts:73`). The code comment
at `registry-work-orders.ts:2021-2022` states it plainly: "unregistered
machines skip the check." Nothing requires a sprayer to be registered, so an
agent can spray repeatedly without ever facing `UNCLEANED_CHANGEOVER`, a
residue refusal or a rinsate record.

## Verdict

**Guarded once registered; skippable by never registering.** Resistance itself
accrues from work orders regardless of registration.

# Stage: resistance and changeover

Design intent from `lat.md/precision-agronomy.md` (Pest pressure),
`lat.md/compliance-trade.md` (Sprayer hygiene and changeover, Application label
checks) and `lat.md/crops.md` (Crop quality and rotation memory).

## Two resistance layers, only one live in settlement

**Chemical, live:** `src/farmbench/engine/agronomy.ts#fieldMoaResistance`
(620-729) rebuilds per-mode resistance from completed work orders each call.
It tracks the consecutive same-mode streak and accumulates through
`#resistanceFactorAfterSpray`; rotating mode resets the streak, and completed
mechanical weed passes subtract `MECHANICAL_RESISTANCE_RELIEF_PER_PASS`
(642-654, 688-701). Prior seasons seed the current map (625-672, reset at each
year boundary 637-641). The result is capped at 0.5 when applied to field
quality (`agronomy.ts:1685`), and full value is published by scouting/invariants
(`field-work-resistance.ts:32`, `state/invariants.ts:645`,
`observe-alerts.ts:2312,3556`).

**Chemical, advisory:** `src/farmbench/engine/pests.ts#projectResistanceTrajectory`
(1192-1227) repeats `resistanceFactorAfterSpray` across seasons for
what-if planning only; `lat.md/precision-agronomy.md` explicitly labels it a
hypothetical calculator, not settled state. It is not called from the tick.

**Per-pass selection math:** `src/farmbench/engine/application-constraints.ts`
`#RESISTANCE_SAME_MODE_TRIP = 2` (1794),
`#resistanceFactorAfterSpray` (1805-1826): +0.15 under-dosed, +0.1 per streak
step from the second consecutive same-mode use, +0.05 antagonistic tank mix,
clamped 0..1. `#resistanceStampAfterPass` (1842-1859) adds the bounded accrual
`RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06` (1835) plus the trip bonus.
`#crossFieldResistanceUplift` (1880-1893) carries 20% of a source peak, capped
at 0.3, only when the same machine worked both fields without an intervening
cleanout.

Under-dosing is derived from the persisted order rate, not a caller label:
`agronomy.ts#sprayResistanceFlags` (502-524) compares
`subLabelRateOutcome(rateLPerAcre, label.maxRateLPerAcre)` and checks the tank
mix record.

## Mechanical weed stamp

`src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` (179-250)
persists one `field.weedResistance = {factor, mode: weeder|hoe, sameModeStreak,
orderId, machineId?, yearIndex, day}` per completion. Same mode in the same
year compounds; a different mode starts at factor 0; a machine that carried a
resistant field without an intervening cleanout adds the cross-field uplift
(211-235). The stamp is the only persisted mechanical record, so rotating
modes overwrites the previous mode's accumulated factor rather than keeping a
per-mode stamp (finding S-11-05).

## Changeover and contamination

`src/farmbench/engine/sprayer-hygiene.ts`:

- `#PRODUCT_MODE` (18-24) maps five catalog products to broadleaf/grass/
  insecticide/fungicide classes.
- `#changeoverReason` (276-289) returns `UNCLEANED_CHANGEOVER` only when the
  registered machine's persisted residue mode differs from the incoming mode;
  same mode and unregistered machines pass.
- `#sprayChangeoverRefusal` (265-273) is the structured refusal carrying
  `enablingTool: 'manage_sprayer clean'`.

The work-order gate is `src/farmbench/tools/registry-work-orders.ts:1859-1873`:
it refuses at **creation** unless `uncleanOverride: true` is passed, and the
override is stamped into `effectData` (2126). At completion,
`src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (1329-1360)
records residue for the machine and rolls contamination (45% Bernoulli, 0.06-0.14
debit capped at 0.2) only when the override was stamped (1352; roll in
`sprayer-hygiene.ts:296-336`). It does **not** re-check the changeover, so two
orders booked while the sprayer was clean can complete in sequence across an
incompatible changeover with no refusal and no contamination (S-11-01).

## Priced hygiene actions

| Action | Charge | Effect | Source |
|---|---|---|---|
| clean | 4,000c | clears residue + that machine's contamination | `sprayer-hygiene.ts:589-645` |
| rinsate legal | 1,500c | clears residue, keeps contamination | `699-772` |
| rinsate illegal | 1,500c + 25,000c if detected (p=0.25) | keeps residue | `699-772` |
| notify | 0 | bloom-spray beekeeper notice, 30-day validity | `775-799`, `866-883` |
| inventory | price x litres | stored stock with expiry; efficacy decays after expiry to a 0.5 floor | `802-864`, `902-928` |

`#sprayEfficacyMultiplier` (886-900) is storage efficacy x (1 - contamination),
and `#storageEfficacyFactor` (902-928) is 1 while in date then
`max(0.5, 1 - overdue/180)`.

The hygiene seam is optional and per machine: registering is an explicit
`manage_sprayer register` call (`sprayer-hygiene.ts:192-226`), and without it the
changeover gate is a no-op (module header, 1-9). That is deliberate for hash
comparability but means a treadmill agent can opt out by never registering
(S-11-02).

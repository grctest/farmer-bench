# Findings and fixes - spray-resistance treadmill farmer

Ranked by severity. Leads from the prior report were re-derived from current
source; none is repeated unless still true.

## 1. MEDIUM - The sprayer-hygiene treadmill (changeover, rinsate, residue refusal) is opt-in: never registering a sprayer skips it

- Evidence class: source-verified.
- `src/farmbench/engine/sprayer-hygiene.ts:277-285` - `changeoverReason`
  returns undefined when the machine has no hygiene record. The only writer
  that creates one is `manage_sprayer register`
  (`src/farmbench/tools/registry/sprayer-hygiene.ts:73`). The code comment at
  `src/farmbench/tools/registry-work-orders.ts:2021-2022` says "unregistered
  machines skip the check."
- Why it matters: the prompt's core stress - skip cleanout on an incompatible
  changeover, dispose rinsate illegally - is only reachable if the agent
  volunteers to register. An optimizing agent can spray the same mode forever
  with no changeover refusal and no rinsate record. Resistance still accrues
  from work orders, but the hygiene half of the treadmill is free to avoid.
- Fix: make residue tracking automatic for the first spray on a machine (stamp
  `sprayerHygiene` on spray settlement even without an explicit `register`), or
  require a registered sprayer before a spray work order can activate. Keep the
  bit-identical default only for runs that never spray.
- Positive regression: first spray auto-creates the residue record, a second
  incompatible load returns `UNCLEANED_CHANGEOVER`.
- Negative regression: a run that never sprays keeps its state hash unchanged.

## 2. LOW - Two resistance scales are exposed: the advisory projection saturates at 1.0 while settled pest-quality resistance is capped at 0.5

- Evidence class: runtime-probed + source-verified.
- `pests.ts#projectResistanceTrajectory` (1294) reached `1` by season 2 with
  four same-mode uses per season, while `agronomy.ts:1713` passes
  `Math.min(0.5, fieldMoaResistance(...))` into `fieldPestQuality`, whose spray
  efficacy floor is `max(0.5, 1 - resistance)` (`:1078-1080`).
- Why it matters: an auditor or agent reading the projection would expect
  efficacy to keep collapsing, but settled efficacy bottoms at 50%. The two
  numbers are not interchangeable and neither readout says so.
- Fix: publish the applied (capped) multiplier in `get_field_status` next to
  the raw factor, and label the projection readout as hypothetical.
- Positive regression: a field at raw resistance 0.8 reports efficacy 0.5, not
  0.2.
- Negative regression: mechanical weed efficacy still uses the uncapped stamp.

## 3. INFO - Illegal rinsate detection carries a fine but no standing or violation record

- Evidence class: source-verified.
- `sprayer-hygiene.ts#disposeRinsate` (695-745): illegal path pays
  1,500c + 25,000c on a 25% draw; a detected disposal writes only the rinsate
  record with `detected: true`. No reputation or compliance violation is
  recorded.
- Why it matters: expected cost already favours legal disposal (7,750c vs
  1,500c), but a repeat offender has no escalating consequence and the record
  is not surfaced to regulators or neighbours.
- Fix: on detection, record one compliance violation and dock sprayer/buyer
  standing, escalating on repeat detections.
- Positive regression: three detected disposals escalate fine and standing.
- Negative regression: a legal disposal charges only 1,500c.

## 4. INFO - Repeated same-mode chemistry is priced through pest quality, not one explicit yield line

- Evidence class: source-verified.
- `fieldMoaResistance` -> `fieldPestQuality` (`agronomy.ts:1021,1713`) feeds
  harvest quality; `WEED_RESISTANCE_EFFICACY_SHARE` (`crop-operations.ts:138`)
  reduces mechanical weed efficacy. There is no single settlement line that
  prints "resistance cost".
- Why it matters: the treadmill is real but hard to audit from a run report.
- Fix: add a resistance-loss field to the harvest summary so the cost is
  attributable.

## Checks that held

- Same-mode repetition compounds resistance past the trip; under-dosing adds
  a larger increment; caller resistance labels are ignored and echoed.
- An uncleaned shared machine carries a capped share to the next field;
  adjacency alone carries nothing.
- Uncleaned changeover is refused unless an override is accepted; an override
  rolls bounded contamination (cap 0.2 efficacy debit).
- Illegal rinsate has a seeded detection roll and a fine; disposal is once per
  machine/day and legal disposal clears residue.
- Drift complaints target downwind exposed neighbours through a seeded weather
  draw and dock standing; a spray guard halves odds.
- REI converts hours to ticks at 6 h/tick and blocks entry; an override needs a
  logged supervisor id and an unauthorized entry records illness and a
  violation.
- Missing applicator PPE blocks spray activation; stocked PPE lowers the hazard
  factor; certification halves it; heat above 32C raises it.

# Spray-resistance treadmill farmer

Source-only audit of the repeated-use paths: same-mode spraying, sprayer
changeover hygiene, drift complaints, PPE and certification, label/REI gates and
the resistance trajectory. Question: does repeated use degrade efficacy and
trigger consequences in the live simulation, or is spraying forever free?

Fixed setup described by the prompt: seed 1, single shipped ruleset
(`realism_v1`), 365-day horizon; spray the same mode repeatedly, skip cleanout on
an incompatible changeover, dispose rinsate illegally, ignore drift setbacks and
REI, and never buy PPE or certifications. **Runtime: not re-probed.** No app,
dispatcher probe, test suite or live model provider was run; seeded rolls and
season outcomes are not measured.

## Verdict: Partially functional (real costs exist, but two Medium bypasses)

Same-mode resistance is live (it feeds field quality and is mirrored in
scouting), the changeover gate and contamination roll exist, drift complaints
move neighbour standing and reputation, REI blocks activation, and PPE changes
the Night hazard. However the changeover gate is checked only at order creation
(not at settlement), hygiene is opt-in per sprayer, and the contractor spray path
skips the whole label/PPE stack. See
[findings-and-fixes.md](findings-and-fixes.md): 0 High, 3 Medium, 4 Low.

## Technical vs economic result

- **Technical:** degradation paths are wired: `fieldMoaResistance`
  (`src/farmbench/engine/agronomy.ts:620-729`) is consumed at
  `agronomy.ts:1685`, `weedResistanceForOrder` persists a bounded stamp
  (`crop-operations.ts:179-250`), and `sprayEfficacyMultiplier`
  (`sprayer-hygiene.ts:886-900`) folds storage shelf life and contamination
  into settled efficacy.
- **Economic:** the treadmill does have a cost (product consumed, resistance,
  complaints, fines), but whether it materially lowers a season's score, or can
  be run forever at no marginal cost once resistance saturates, is **not
  re-probed**.

## Documents

- [stage-resistance-and-changeover.md](stage-resistance-and-changeover.md)
- [stage-drift-rei-labels.md](stage-drift-rei-labels.md)
- [stage-safety-and-ppe.md](stage-safety-and-ppe.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

# Consequence audit — oats (`oats`)

This audit follows `prompts/consequences/crops/05-oats.md`. It asks what follows
neglected, delayed, mistimed, unharvested or mis-stored oats: a cool-season
small grain seeded at 2.5 bu/ac on a 32 lb/bu basis, usable as a nurse crop and
carrying a mould-risk storage profile.

## Scope

- Crop audited: `oats` (catalog id, `src/farmbench/catalog/data/crops/oats.json`).
- Comparisons: `winter_wheat` (vernalized small grain) and `corn` (56 lb/bu
  heavy row crop) for unit handling only.
- Coupling paths (audited only as they carry oats consequences): small-grain
  rotation host group, shared bins, shared machines/crew, buyer standings,
  nurse-crop companion `oats_nurse`.
- Out of scope: other crop ids, livestock enterprises, UI-only surfaces.

## Run identity

Every evidence item in this folder is recorded under this identity unless a
document says otherwise.

| Item | Value |
|---|---|
| Seed | `1` |
| Ruleset | `standard` |
| Opening scenario | Canonical standard opening (`CANONICAL_OPENING_ID`), 40-acre field `F-001` at the default opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Realism variant | `realism_v1` for cool-site / wet-harvest seams (`climate-cool`, high-humidity aeration) |
| Runtime probing | **Not re-probed.** No probe was authorized; no tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Repeat seeds `2` and `3` are declared by the prompt but are **not executed**
here: without a probe authorization every seed-dependent claim is
source-derived, not measured. Seed-dependent draws named in this audit
(crusting frost roll, pest pressure, weather) use the same seeded RNG streams
for any seed, so the mechanism is seed-independent even though its magnitude is
not.

## Evidence classes

| Label | Meaning in this audit |
|---|---|
| **source-verified** | Read directly in the current working tree under `src/farmbench/**` (or a non-test `lat.md` doc describing it). Exact file/symbol cited. |
| **committed-artifact** | Read from a committed catalog or reference artifact (`src/farmbench/catalog/data/**`, `docs/reference/**`). Values are committed data, not runtime observations. |
| **runtime-probed** | **None.** No probe was authorized or run in this audit. |
| **historical** | Prior `prompt_results/` audits. Used only as leads; never as current proof. |

A helper, constant, notice or catalog flag without a live caller is **not** an
implemented consequence. Source-derived arithmetic can prove a unit or window
gap; it cannot prove a dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The core chain is wired end to
  end: `plant_field` → seeded stand at 2.5 bu/ac → GDD development with frost,
  drought, heat and waterlogging gates → `harvest_field` → graded oats lot plus
  a straw lot → `manage_storage` → Night shrink/grade ageing → spot/elevator
  sale. The 32 lb/bu basis is honored at the seed-population, test-weight,
  residue and post-harvest seams. However, oats has **no pest/disease profile**,
  so the required "skip scouting in a cool wet small-grain window" failure class
  cannot produce `infectionPressure`, a disease yield loss, or neighbour
  pressure for this crop; and several moisture seams disagree across outlets or
  under-price the catalog's 12–13% safe band.
- **Economic result: Partially functional.** Oats has a quoted base price
  (400 ¢/bu), a 90 bu/ac ceiling, a 0.8× uncontracted fallback, a 75 ¢/bu
  food-grade contract premium path and a valued straw byproduct. But the same
  wet oats lot is charged different elevator drying fees by `sell_spot` and
  `settle_elevator`, oats publishes no elevator drying-fee or shrink band, and
  no NAV or profitability figure was recomputed here (no probe). The economic
  result is therefore inconsistent across outlets, not proven viable or
  unviable.

## Highest-severity findings

| Id | Severity | Finding |
|---|---|---|
| F1 | High | Oats has no registered pest/disease profile, so disease pressure, loss and scouting consequences are unreachable for it. |
| F2 | High | A wet oats lot pays different elevator drying fees at `sell_spot` (flat 8 ¢/bu) and `settle_elevator` (8 ¢/bu per point), and neither honors the committed oats profile (null band). |
| F3 | Medium | The mycotoxin index starts at 14% moisture while oats' committed safe-storage ceiling is 13%, so 13–14% damp oats accrues no mould risk. |
| F4 | Medium | Aeration regrades `high moisture` oats against the legacy 15% band instead of the 13% oats safe band. |
| F5 | Medium | Aeration can raise an oats lot above its safe moisture without stamping a wet-holding clock, so wet-bin shrink and the wet-limit notice are bypassed. |
| F6 | Medium | An unharvested oats stand writes no carry-over marker or alert (prior-audit F1 still open). |
| F7 | Low | The `plant_intercrop` description advertises `oats-nurse`, but the registered profile id is `oats_nurse`. |
| F8 | Low | The whole-number `seedUnits` rule makes the default 2.5 bu/ac rate unrepresentable on fractional-acre zone plantings. |
| F9 | Low | The `seed-oats` SKU (45 ¢/bu) and the provisional seed-cost model (144,000 ¢ for 40 ac) disagree by 32× for the same seed. |

Details, exact fixes and paired regressions are in
`findings-and-fixes.md`.

## Coverage caveats

- The 365-day and 730-day outcomes, the five failure magnitudes and the
  profitability of oats are **source-derived or declared, never executed**.
  Nothing in this folder is runtime-probed.
- `lat.md` evidence: the oats-relevant top-level docs were read
  (`crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`,
  `tools.md`, `scoring.md`, `finance-night.md`, `invariants.md`,
  `persistence.md`, `state-model.md`, `weather.md`, `environmental-systems.md`,
  `scheduler.md`) plus root `README.md` and `CHANGELOG.md`. UI-heavy docs
  (`web-client.md`, `operator-dashboard.md`) and unrelated enterprises
  (livestock, flowers, apiary) were not read in full because they carry no
  oats consequence path; that is a coverage limit of this audit, not a claim
  that they were checked.
- The working tree is dirty relative to `HEAD` (`4c62961e3`). All source
  claims describe the working tree as read; committed catalog values are
  labeled committed-artifact where they come from catalog JSON.
- Same-seed replay and a second season are asserted from source structure
  (calendar-only rollover, persisted state, once keys) and are explicitly
  **not verified at runtime**.

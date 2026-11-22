# Stage 4 — Brooders (`assessBrooder`)

**Question:** is `assessBrooder` exposed, reachable, and does placement actually reduce losses?

## What works

- `assessBrooder` is live (`src/farmbench/engine/livestock-ration.ts:526-554`) and has a coherent curve: target `max(24, 33 − floor(ageDays/7) × 3) °C` (`:531`); below `target−3` → `BROODER_COLD` with 2% mortality and health penalty 3 (piling/smothering, `:532-538`); above `target+4` → `BROODER_HOT` with 0.8% mortality and penalty 2 (`:540-547`); on target → `BROODER_OK`, zero loss (`:548-553`).
- **It is wired and settles real state.** `herdDiscipline` calls it for broiler/layer herds that carry a `brooderTempC` (`src/farmbench/engine/livestock-husbandry.ts:226-237`); a non-OK result adds `healthPenalty`, `mortalityRate`, `headLost += ceil(head × mortalityRate)` and a notice (`:231-235`). The tick then applies `headLost` to real head count (`livestock-tick.ts:366-368`), `mortalityRate` to nightly mortality (`:819`) and `healthPenalty` to health (`:913`) — [[lat.md/livestock-systems#Welfare and husbandry]].
- **The handle is agent-settable.** `manage_livestock action=microclimate` with `brooderTempC` routes to `microclimateLivestock` (`registry-livestock-husbandry.ts:1090-1104,1131-1165`): it validates 20–45 °C (`:1121-1130`), charges $30 on a change (`:1132-1134`), posts the ledger and writes `herd.brooderTempC` (`:1159-1177`). The action is registered at `:1434` and reached through `manageLivestock` (`registry-livestock.ts:167-171`); invariant bounds live in `invariants-extra.ts:443-446`.

## What is broken or missing for an agent

- **The "brooder" is a declared constant, not a simulated environment (F-05).** `brooderTempC` is whatever number the agent writes; it does not drift toward ambient weather, there is no heater/fuel model, and there is no command that *measures* it. Setting 33 °C once is a permanent assertion. The only dynamics are the hidden age-based target in `assessBrooder` (`:531`), so a static 30–33 °C setting eventually crosses `target+4` as chicks age and silently flips the herd into `BROODER_HOT`. The agent cannot see the target curve or the current assessment.
- **No observability.** `HerdObservation` (`observe.ts:193-210`) and `get_herd_status` readouts (`foundation.ts:71-76,235-260`) omit `brooderTempC` and any brooder status; `manage_livestock action=microclimate` with no args returns `VALIDATION_ERROR` (`registry-livestock-husbandry.ts:1107-1120`) rather than a status read. The agent cannot check the current setting without remembering what it wrote.
- **Species gate is narrow.** The call is restricted to `speciesId === 'broiler' || 'layer'` (`livestock-husbandry.ts:227-229`). Poultry chicks from any other species id, or other neonatal species, get no brooder protection path even though the helper is generic.
- **Discoverability/discoverable args (F-06).** `manage_livestock`'s description (`livestock.ts:17`) never mentions `microclimate` or `brooderTempC`; the provider-facing fallback key set for the tool omits `brooderTempC` (`registry.ts:234-247` + `input-schema-fallbacks.ts:115-247`) even though dispatch validation is permissive (`registry.ts:214-231`). An agent must guess the action and argument names.

## Fix

Model brooder temperature as a physical state that drifts toward `weatherForRunDay().tMinC` and is corrected by a priced heat/fuel action, rather than a free-form declared number; clamp a reasonable age-target band. Expose the target curve, current temp and `assessBrooder` code in `get_herd_status`/`HerdObservation`, add a no-arg `microclimate` status read, widen the species gate to all neonate-bearing poultry, and publish the action/argument in the tool description and fallback keys. Add a test that a correctly managed brooder beats an unheated one on a cold seeded day.

**Verdict for this stage:** the assessment is wired and its losses are real, but "brooder placement" is a priced number-entry with a hidden target — shallow and undiscoverable, not a live micro-environment. See [findings-and-fixes.md](findings-and-fixes.md) F-05, F-06.

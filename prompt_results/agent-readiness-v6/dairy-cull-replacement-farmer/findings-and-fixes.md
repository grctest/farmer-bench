# Findings and fixes

## DC-F2 (prior Medium F2) — Medium — Deadstock rejection names the wrong remedy
- **Owner:** `src/farmbench/engine/livestock-sale-gate.ts` (line 134; enabling-tool mapping for `DEADSTOCK_NOT_SALEABLE`).
- **Evidence (source-verified):** the refusal maps to `manage_livestock action:depopulate`. Disposal is `husbandry_task task=dispose` (or `manage_predation action=dispose` when predation is registered); `depopulate` is a reportable-disease action with a required positive head count and does not retire dead individual rows.
- **Impact:** an agent following the hint can spend rounds without clearing the block.
- **Fix:** map `DEADSTOCK_NOT_SALEABLE` to `husbandry_task` with `task: 'dispose'` (and the predation variant when registered), matching the disposal slice's real surface.
- **Positive regression:** after a deadstock refusal, calling `husbandry_task task=dispose` clears the block and the next sale succeeds.
- **Negative regression:** a healthy herd never sees the code.

## DC-F1 (prior Low F1) — Low — Lactation premium uses the wrong herd
- **Owner:** `src/farmbench/tools/livestock/registry-livestock.ts` (the `dairyReplacementValuation` call at line 3465).
- **Evidence (source-verified):** the first dairy herd strips caller `lactating`/`lactationDay` (echoed) and the premium is priced from `persisted: productiveHerd`, where `productiveHerd` is the target herd found for the purchase. When several dairy herds exist, that may not be the herd receiving the animal.
- **Fix:** resolve the receiving herd (the one the purchase is scoped to) and price from its persisted lactation, or refuse an ambiguous target.
- **Positive regression:** buying into herd B prices B's lactation, not the first dairy herd's.
- **Negative regression:** a single dairy herd behaves as today.

## DC-F3 (prior Low F3) — Low — No pre-trade quote for `cull_livestock`
- **Owner:** `#cullQuoteForHerd` (2575) is wired to `manage_livestock action:sell` (2746), not to the `cull_livestock` entry.
- **Fix:** expose the same quote in the `cull_livestock` status/read (or as `dry_run` preview).
- **Positive regression:** an agent can see the cull quote before committing.
- **Negative regression:** the settled value remains engine-derived.

## DC-F4 (prior Low F4) — Low — Replacement pressure is advisory only
- **Owner:** `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd`.
- **Evidence (source-verified):** live callers are status reads (`registry-livestock-depth.ts:961`, `foundation.ts:448`); no tick or pricing path uses it.
- **Fix (optional):** surface the target in observation deadlines so it becomes an actionable signal, or document it as advisory.
- **Positive regression:** a status row includes the target and an enabling tool.
- **Negative regression:** no state change from reading it.

## Not reproducible (re-verified in current source)
- **DC-01:** a first dairy herd strips caller `lactating`/`lactationDay` and echoes them; the premium is priced from persisted herd state via `dairyReplacementValuation`.
- **DC-02:** `replacementTargetForHerd` has live callers (`registry-livestock-depth.ts:961`, `foundation.ts:448`).

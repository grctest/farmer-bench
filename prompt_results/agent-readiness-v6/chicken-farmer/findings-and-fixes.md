# Findings and fixes - chicken farmer

Prior-audit notes in the prompt are **historical** leads only; each item below was re-checked against current source. Resolved-in-prompt items (`set_eggs` planning, caller-forged husbandry skill, unified `livestockSaleGate`) are not re-reported.

## CHK-01 - Registered layer program can only reduce egg output (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (registered branch, lines ~545-553) consuming `src/farmbench/engine/poultry.ts#layerProductionFactor` and `#layerLayMultiplier`/`#layerAgeFactor`.
- **What:** For a registered layer herd, daily units are `base x yieldMultiplier x wildlife x min(1, layingHead/head) x multiplier`, where `multiplier = lightFactor x shellFactor x ageFactor` and each factor is `<= 1`. An unregistered layer herd receives `base x yieldMultiplier x wildlife`. Registering (`manage_poultry action=register`) therefore cannot increase output and usually decreases it; the age factor additionally tapers to 0.6 while the unregistered flock never tapers.
- **Why it matters:** the advertised opt-in layer program (photoperiod, shell quality, molt) is economically dominated by ignoring it. It is not a dead loop - it runs - but its intended production variable moves the wrong way.
- **Fix:** in `layerProductionFactor`, normalize the multiplier against a mature baseline (e.g. divide by the maximum attainable factor) or make the registered flock's base rate strictly higher than the unregistered baseline (persistency premium). Keep the cap at 1 for `layingHead/head`.
- **Positive regression:** register a mature layer flock at 14 h light; assert daily egg units `>=` the unregistered same-flock baseline and that the age taper is the only reduction.
- **Negative regression:** a flock with `photoperiodHours: 8` must still lay far less than one at 14 h, and `layingHead` must never exceed herd head.

## CHK-02 - Forced molt has no lay reset after recovery (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/poultry.ts#startForcedMolt` (charge 2,500) and `#advanceLayerProgramNight` (molt recovery, lines ~846-858); suppression in `#layerProductionFactor` (`batch.moltDay !== undefined ? 0.15 : ...`).
- **What:** during the 45-day molt window output is 15%; at recovery the code deletes `moltDay`/`moltYearIndex` and adds +4 shell quality. The age taper is not reset and no persistency field is restored, so the paid action never returns the flock to a higher laying level than before it.
- **Fix:** on recovery, reset the batch age basis (or add a persisted `persistencyResetDays` offset consumed by `layerAgeFactor`) so the molt actually buys a second lay curve; otherwise remove the "persistency reset" claim and price it as a shell-quality treatment.
- **Positive regression:** molt a late-cycle flock, advance 45+ nights, assert the post-recovery multiplier is at least the pre-molt multiplier plus a documented margin and that the 2,500 c charge posted once.
- **Negative regression:** a batch already molting returns `ALREADY_MOLTING` without a second charge; a herd with two laying batches and no `batchId` returns `BATCH_REQUIRED`.

## CHK-03 - No fixed-seed layer/broiler-only margin (High)

- **Evidence class:** committed-artifact (absence of evidence), historical lead "still open" confirmed by the prompt's own notes.
- **Where:** `docs/reference/scripted-year-baseline.json` (mixed scripted driver); no poultry-only driver in `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`.
- **What:** the only committed economic anchor is a mixed-enterprise scripted year that is unprofitable on seeds 1-3. It neither proves nor disproves poultry-only profitability, and no runtime probe was authorized.
- **Fix:** add a poultry-only lifecycle driver (buy layers, register, light, collect, sell eggs; broiler batch) and a committed paired baseline with a provisional band.
- **Positive regression:** the poultry driver runs 365 days to a terminal state, invariants hold, and its NAV is reported with `basis: provisional-interim`.
- **Negative regression:** a no-op run still returns the frozen golden hash, and the band check raises on a non-finite opening NAV.

## CHK-04 - Molt/status readouts rely on caller batch selection (Low)

- **Evidence class:** source-verified.
- `molt` requires a `batchId` only when ambiguous (`BATCH_REQUIRED`), and `light` stamps every eligible batch when omitted. This asymmetry is documented but easy to misuse; the status payload does not name which batch a bare `molt` would hit. Fix: include `eligibleBatchIds` in the `BATCH_REQUIRED` data. Positive: multi-batch herd returns the list. Negative: single-batch herd still succeeds without an id.

## Not confirmed / not re-reported

- `set_eggs` multi-batch planning (`batchesPlanned`, `expectedPlacementDays`): present in `PoultryResult`.
- Unified sale gate and head/value write-down: documented at `src/farmbench/engine/livestock-sale-gate.ts`; no contradicting source found.
- No duplicate `manage_poultry` registration was found.

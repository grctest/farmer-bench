# Verification — compost windrow

Re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `engine/manure-storage.ts#MANURE_STORAGE_KINDS` | present | yes (`:87`) | yes | 9 |
| `engine/manure-storage.ts#registerManureFacility` | present | yes (`:341`) | yes | 3 |
| `engine/manure-storage.ts#dailyManureKg` | present | yes (`:525`) | yes | 4 |
| `engine/manure-storage.ts#advanceManureStorageNight` | present | yes (`:556`) | yes | 3 |
| `engine/manure-storage.ts#haulManure` | present | yes (`:741`) | yes | 4 |
| `engine/manure-storage.ts#applyFinishedCompost` | present | yes (`:979`) | yes | 3 |
| `engine/manure-storage.ts#buildCompostPile` | present | yes (`:856`) | yes | 6 |
| `engine/manure-storage.ts#turnCompost` | present | yes (`:930`) | yes | 5 |
| `engine/manure-storage.ts#COMPOST_TURNS_REQUIRED` | present | yes (`:100`) | yes | 13 |
| `engine/manure-storage.ts#COMPOST_CURE_DAYS` | present | yes (`:101`) | yes | 9 |
| `engine/manure-storage.ts#COMPOST_FINISHED_SHARE` | present | yes (`:102`) | yes | 4 |
| `engine/manure-storage.ts#MAX_COMPOST_WINDROWS` | present | yes (`:110`) | yes | 6 |
| `engine/manure-storage.ts#MAX_MANURE_FACILITIES` | present | yes (`:109`) | yes | 8 |
| `engine/manure-storage.ts#manureAlerts` | present | yes (`:1162`) | yes | 5 |
| `engine/manure-storage.ts#mmpCadenceView` | present | yes (`:1283`) | yes | 7 |
| `engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | present | yes (`:17`) | yes | 5 |
| `engine/manure-management.ts#manureManagementStatus` | present | yes (`:204`) | yes | 8 |
| `engine/manure-management.ts#mmpCadenceStatus` | present | yes (`:152`) | yes | 2 |
| `engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | present | yes (`:814`) | yes | 2 |
| `engine/waste-system.ts#wasteCollectionDue` | present | yes (`:135`) | yes | 8 |
| `engine/waste-system.ts#deadStockDeadlineHours` | present | yes (`:379`) | yes | 14 |
| `engine/waste-system.ts#pollutionLiabilityCents` | present | yes (`:929`) | yes | 3 |
| `engine/waste-system.ts#manureStorageSafe` | present | yes (`:450`) | yes | 8 |
| `engine/manure-application.ts#MANURE_PROFILE_BANDS` | present | yes (`:38`) | yes | 2 |
| `engine/manure-application.ts#manureSetbackCheck` | present | yes (`:722`) | yes | 10 |
| `engine/manure-application.ts#manureWinterSpreadAssessment` | present | yes (`:281`) | yes | 6 |
| `engine/manure-application.ts#MANURE_SETBACK_M` | present | yes (`:636`) | yes | 6 |
| `engine/manure-application.ts#MANURE_SETBACK_FT` | present | yes (`:649`) | yes | 5 |
| `engine/soil-amendments.ts#applySoilAmendment` | present | yes (`:222`) | yes | 5 |
| `engine/tick.ts#runTick` | present | yes | yes | 9 |
| `engine/observe.ts#buildObservation` | present | yes | yes | 43 |
| `engine/ledger.ts#postLedgerEntry` | present | yes | yes | 517 |
| `engine/state/invariants.ts#assertStateInvariants` | present | yes | yes | 32 |
| `engine/state/invariants-extra.ts#assertManureStorageState` | present | yes (`:1500`) | yes | 2 |
| `engine/state/manure-invariants.ts#assertManureStorageMassConservation` | present | yes (`:322`) | yes | 2 |

## Live-caller verification

| Helper | Caller(s) confirmed | Evidence class |
|---|---|---|
| `advanceManureStorageNight` | `engine/finance-system.ts:184` (the Night composer; also imported at `:46`) | source-verified |
| `manureAlerts` | `engine/observe-views.ts:7625` (`buildObservationTail`); `tools/registry/manure-storage.ts:236` (`status`) | source-verified |
| `manureStorageSafe` | `engine/manure-storage.ts:1199` (freeboard alert); `tools/registry/manure.ts:620` (`apply_manure`) | source-verified |
| `manureReconciliation` | `engine/manure-storage.ts:560`/`:1209`; `tools/registry/manure-storage.ts:246` | source-verified |
| `mmpCadenceView` | `engine/manure-storage.ts:1215`; `engine/observe.ts:5347`; `tools/registry/manure-storage.ts:245` | source-verified |
| `mmpCadenceStatus` | `engine/manure-management.ts:269` (via `manureManagementStatus`) | source-verified |
| `applySoilAmendment` | `engine/manure-storage.ts:1000` (`applyFinishedCompost`) | source-verified |
| `manureStorageAnimalUnits` | `engine/manure-management.ts:240`; `engine/manure-storage.ts:1080` | source-verified |
| `structuresWearNight` | `engine/finance-system.ts:163`; decrements `manureStorage.facilities[].conditionPct` (`structure-wear-night.ts:33-45`) | source-verified |
| `assertManureStorageState` / `assertManureStorageMassConservation` | `engine/state/invariants.ts:205-209`; `runner/dispatcher.ts:1660` | source-verified |

## Zero-caller check

- Prompt-named helpers with **no** live caller found in the compost seam: none. Every prompt-named helper resolves to at least the tool, Night, observation or invariant path above.
- `manureOverflowMarks`, `manureStorageLastHerdKg` are written/read by `advanceManureStorageNight` and `removeManureFromPool`; both invariants check them.

## Committed artifacts (not executed here)

- `tests/unit/engine/manure-storage.test.ts` — cover/registers/overflows/hauls/composts/cures/applies/alerts/invariant/registries; includes a full build → 3 turns → cure → apply sequence and a dispatcher reachability test for `manage_manure`.
- `tests/unit/final-pest-manure-waste.test.ts` — "a windrow carries feedstock identity and books turn then cure hours".
- `tests/unit/manure-fixes-gates.test.ts` — "finished compost uses its feedstock species and honours a setback breach".
- `tests/manure-compliance.test.ts` — "pile and turn charge owner hours and refuse to exceed the daily band", "cure posts recorded labour hours once at the published wage", "named caps and feedstock reconciliation reject corrupt state", and the MMP cadence-threshold suite.
- `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` — cross-file readiness checks touching the manure storage seam.

All of the above are dated artifacts, not proof that today's source behaves identically; they were not run (`bun test` was excluded by the prompt).

## `lat.md` references resolved

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| root `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 36
- Missing anchors: 0
- Zero-caller prompt-named anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes: 0 (not authorised)

## What was not verified

- Fixed-seed 365-day dispatcher run and terminal state.
- Second-season mass/date persistence under a real rollout.
- Whether `get_observation` and the UI chairs render `manureReadiness.windrows` identically to the engine.
- Whether an unregistered species (`sheep`, `guardian_dog`) windrow trap is reached by the default provider prompt in practice.

---

## Post-remediation verification (2027-01-02)

All commands were run from the repo root with the shared working tree (other entity-readiness workers editing concurrently).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/compost-windrow-readiness.test.ts` | **pass** — 13 pass / 0 fail (new regression suite) |
| `bun test tests/unit/engine/manure-storage.test.ts` | **pass** — 13 pass / 0 fail |
| `bun test tests/manure-compliance.test.ts` | **pass** — 5 pass / 0 fail |
| `bun test tests/unit/tools/manure-schema-and-invariant.test.ts` | **pass** — 8 pass / 0 fail |
| `bun test tests/unit/v6-manure-nutrient-plan-farmer.test.ts` | **pass** — 15 pass / 0 fail |
| `bun test tests/unit/final-pest-manure-waste.test.ts` | **pass** — 4 pass / 0 fail |
| `bun test tests/unit/engine/manure-application.test.ts` | **pass** — 4 pass / 0 fail |
| `bun test tests/unit/manure-fixes-gates.test.ts` | 3 pass / **2 fail** — `caller variance and setback flags are ignored and echoed`, `a recorded variance lifts the winter efficacy cut`. Both fail with `INVARIANT_VIOLATION … [livestock] herd H-DAIRY exceeds species housing cap (100 > 40)`, originating from an unrelated concurrent uncommitted edit in `src/farmbench/engine/state/invariants-livestock.ts`; their `apply_manure` fixture was not modified by this report. |
| `bun test tests/unit/tools/result-code-inventory.test.ts` | 1 pass / **1 fail** — the failure lists 34 unregistered emitted codes from other concurrent workers' uncommitted edits. Both codes added by this report (`INSUFFICIENT_CAPACITY`, `UNSUPPORTED_SPECIES`) are registered in `tools/tool-codes.ts` and do not appear in the received-missing list. |
| `bunx biome check` (touched files) | **pass** — no errors; remaining `noShadow` diagnostics are pre-existing |
| `bunx tsc --noEmit -p <scoped temp tsconfig>` (touched files + new test) | **pass** — exit 0 |

### New regression test map

`tests/unit/engine/compost-windrow-readiness.test.ts`:

1. CW-01 sheep feedstock resolves to a profile and applies
2. CW-01 unknown feedstock is refused at build and a windrow can be discarded
3. CW-02 disposing a facility with a windrow is refused as a precondition
4. CW-03 a second same-day compost application is refused without consuming the windrow
5. CW-04 a missed turn carries a dated deadline and posts one fine per window
6. CW-05 compost and raw manure share one animal-unit authority
7. CW-06 compost cost scales with applied mass and records it
8. CW-07 turns cap at three and the cure cash charge is cure labour only
9. CW-08 an unfiled initial MMP posts one late penalty after the deadline
10. CW-09 spreading compost requires an owned fertilize-capable spreader
11. CW-10 snake_case windrow_id is aliased to windrowId
12. CW-11 status exposes finished mass, age and cure target
13. CW-12 get_mmp_status facilities list registered storage with its AU

### Golden/reference artifacts

No golden hashes or reference-year artifacts were regenerated (per task instructions). Two behaviour changes can move a fixed-seed trajectory: the compost spreader gate and the late-turn fine. Reference coverage for a run that builds a windrow and does not turn it within seven days, or spreads compost without a spreader, should be regenerated by the owning process before comparing hashes.

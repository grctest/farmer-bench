# Stage 3 — Bloom overlap

**Scope:** `pollinationSensitivity` and `pollinationFactor` change fruit set or grade only when hives are present during the actual bloom window.

Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — the factor is live for annual crop stands at flowering and harvest, but it cannot affect the perennial orchard block, and four of the five orchard profiles have sensitivity 0.**

The annual path is coherent: `pollinationFactor` is computed at the flowering stage and at harvest from state hives and field weather, with `pollinationFactor` clamped to `[1 - 0.15s, 1 + 0.15s]`. For the prompt's block, there is no flowering stage, no `cropStand`, no `bloomOverlapDays` accrual, and no pollination input to `perennialBlockFactor`/`harvestBlock`; the only profile with a non-zero sensitivity is `apple` in `CROP_POLLINATION`. (F106-03, F106-04, F106-05.)

## Gate evidence matrix

| Gate | Result | Evidence | Source (line) | Class |
|---|---|---|---|---|
| Exposed | pass (annual) | `pollinationSensitivity`, `pollinationFactor`, `canonicalPollinationFactor` exported; `CROP_POLLINATION` table is the single sensitivity/density authority; `BLOOM_CROPS` derived from it | `src/farmbench/engine/bees.ts:697`, `747`; `src/farmbench/engine/pollination-crops.ts:20-55`; `src/farmbench/engine/agronomy-field-weather.ts:8` | source-verified |
| Reachable | partial | Flowering tick uses `field.cropStand?.stage === 'flowering'`; harvest uses `harvestPollinationValueFactor`; the apiary Night tick only counts `bloomOverlapDays` for fields whose `cropStand` is flowering (or GDD-projects flowering). Dedicated block fields have no stand, so they never enter either branch. | `agronomy.ts:1420-1435`; `crop-completion-harvest.ts:224-256`; `bees.ts:1810-1860` | source-verified |
| Executed | pass (annual) | `pollinationFactor = clamp(1 + 0.15*sensitivity*(2*coverage*forage - 1))`; `coverage = min(1, effectiveHives/(acres*requiredHivesPerAcre))`. At night the daily record's `pollinationFactor` multiplies `biologicalYieldPerAcre` growth; at harvest it multiplies `settledValueFactor`. | `bees.ts:747-777`; `src/farmbench/engine/phenology.ts:855-870`; `crop-completion-harvest.ts:1452-1464` | source-verified |
| Effective | **partial** | Annual: changes yield growth and harvest value; it does **not** enter `worstGrade` (see F106-02). Block: no caller, so no change to fruit set, grade or `valueCents`. `CROP_POLLINATION` contains apple (0.9) but not grape, peach, cherry or strawberry, so sensitivity is 0 for those four. | `pollination-crops.ts:20-38`; `bees.ts:697-699`; `crop-completion-harvest.ts:1531-1550`; `perennial-blocks.ts:1465-1518` | source-verified |
| Observable | partial | Annual `get_field_status` publishes `pollination` and `pollination_deficit` only while the stand is at `flowering`; `get_apiary_quality`/observation publishes bloom state; block observation publishes `yearsToBearing` but no pollination block. | `registry/observability.ts:805-875`; `perennial-blocks.ts:1523-1720` | source-verified |
| Settled & durable | n/a for block | Contract `bloomOverlapDays` / `standFloweringDays` are persisted and consumed by the fee; they do not feed the block's harvest. | `bees.ts:1810-1860`, `1910-1925`; `perennial-blocks.ts:961` | source-verified |
| Repeatable & economical | **fail** | Apple/grape/peach/cherry cannot reach `bearingAgeYears` in the 365-day horizon (F106-01); no bloom/pollination effect can be monetised inside the run. | `perennial-blocks.ts:112-200`, `979` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | No direct tool: engine evaluation at the agronomy flowering tick and at harvest; readback via `get_field_status`/observation |
| Registration & availability | `get_field_status` is always readable in the observation surface; `pollination` block emitted only for a flowering `cropStand` with sensitivity > 0 |
| Dispatcher path | Observation tools are read-only exports; no mutation argument reaches `pollinationFactor` |
| Handler | `agronomy.ts` tick → `canonicalPollinationFactor` → `pollinationFactor`; harvest → `harvestPollinationValueFactor`; observation → `pollinationHiveDeficit` |
| Engine mutation | `CropStand.qualityHistory` records `pollinationFactor`; `biologicalYieldPerAcre` scales by it; harvest `settledValueFactor` includes `harvestPollination`; `bloomOverlapDays` accumulates on the contract |
| Scheduler / Night caller | Agronomy night tick (`agronomy.ts`), apiary night tick (`bees.ts#createApiarySystem`), harvest completion (`crop-completion-harvest.ts`) |
| Persisted state / invariants | `CropStand.qualityHistory[].pollinationFactor`, `ApiaryPollinationContract.bloomOverlapDays`, `standFloweringDays`; invariants require the factor in [0.85, 1.15] (`state/invariants.ts:1276-1299`) |
| Observation / alerts | `pollination.factor`, `shortfallPct`, `hivesRequired`, `hivesEffective`, `bloomSprayHiveRisk`; `pollination_deficit` |
| Ledger / NAV | Indirect: harvest yield/value changes; no direct ledger entry; block harvest value flows to fruit-lot inventory then cash |
| Exact source symbols | `pollinationSensitivity`, `pollinationFactor`, `canonicalPollinationFactor`, `harvestPollinationValueFactor`, `bloomOverlapDays` accrual, `perennialBlockFactor` |
| Evidence class | source-verified; no runtime re-probe |

## Traced behaviour and gaps

1. **Window condition.** The contract window is derived from the stand's GDD projection at 50–70% (`pollinationOffers`), and settlement requires `bloomOverlapDays > 0` for delivery (`bees.ts:1848-1864`). This correctly conditions delivery on hive presence inside the window for annual stands.
2. **Blooms and grade.** `pollinationFactor` changes yield growth and harvest value. It is not part of the `worstGrade([...])` list (`crop-completion-harvest.ts:1531-1550`), so it cannot change a grade. No block pathway exists.
3. **Table coverage (F106-05).** Only `apple` of the five `PERENNIAL_PROFILES` appears in `CROP_POLLINATION`; grape/peach/cherry/strawberry are absent, so `pollinationSensitivity` returns 0 for them and `BLOOM_CROPS` excludes them.
4. **Hardcoded profile vs stand.** The block's own profile harvest gate (`PERENNIAL_PROFILES`) is unrelated to `pollinationFactor`; `perennialBlockFactor` uses age, prune, crop load, frost, disease, biennial and noise only.

## Findings referenced

- F106-03 (Critical): product cannot be offered for a block.
- F106-04 (Critical): block harvest does not consume pollination.
- F106-05 (Medium): missing perennial sensitivity entries.


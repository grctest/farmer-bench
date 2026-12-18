# Stage 3 — Bloom overlap

**Strategy question:** do `pollinationSensitivity` and `pollinationFactor` change fruit set or
grade only when hives are present during the actual bloom window?

**Stage verdict: NOT EFFECTIVE for the orchard.** The bloom-timing path is live and correctly
shared between the flowering tick and harvest for **annual** pollination-dependent crops, but
it is gated on a flowering annual `cropStand`. A perennial block never has one, so no amount
of bloom overlap or placed hives changes the fruit lot. Finding F106-04 (High); F106-01 keeps
standard orchard blocks from bearing at all.

All claims below are **source-verified** (static trace; dispatcher not re-probed).

## Evidence matrix

| Claim | Source symbol (current) | Class | Result |
| --- | --- | --- | --- |
| One authority converts hives + weather into a factor | `src/farmbench/engine/bees.ts#pollinationFactor` (`:688-713`) | source-verified | Pass — coverage `min(1, hives/(acres×required))`, forage clamp, factor `1 + 0.15·sensitivity·(2·coverage·forage − 1)`, bounded to `1 ± 0.15·sensitivity` |
| Per-crop sensitivity/density published | `bees.ts#CROP_POLLINATION` (`:617-639`), `#requiredHivesPerAcre` (`:642-644`), `#pollinationSensitivity` (`:647-649`) | source-verified | Pass for annual crops; the `apple: [1, 0.9]` row (`:623`) has no live settlement caller |
| Advisory sensitivity is not double-applied | `bees.ts#pollinationSensitivityForEffect` (`:608-615`, comment `:603-606`) | source-verified | Pass — explicitly mapping-only |
| Same effective hive count at both gates | `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` (`:8`); `agronomy.ts:1393-1412`; `crop-completion-harvest.ts:225-249` | source-verified | Pass — both callers sum on-farm `effectiveHives` + `rentedHivesForField` and pass field weather |
| Factor reaches harvest settlement | `crop-completion-harvest.ts#harvestPollinationValueFactor` (`:217-249`), `settledValueFactor` (`:1367-1379`) | source-verified | Pass for annual lots; root crops capped at 1 (`:246-248`) |
| Factor reaches the orchard fruit grade | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1004`, `:1017-1027`), `#perennialBlockFactor` (`:1466-1515`) | source-verified | **Fail** — grade comes only from age/prune/load/frost/disease/biennial/noise; no pollination input |
| Bloom window is real and agent-visible | `bees.ts#apiaryBloomActive` (`:674-684`), `agronomy.ts:1717` sensitivity check, `get_field_status` `pollinationPct` (`observe-views.ts:3127-3131`, `:3219`) | source-verified | Pass for annual stands; calendar bloom is advisory (`apiaryBloomActive`) and never books work |

## Complete trace

- **Public tool / action and schema:** no dedicated pollination tool — bloom overlap is an
  engine effect reached through `manage_bees` placement/contract actions and the existing
  annual field-work tools. Observation is read through `get_field_status` (`observability`
  group), `get_apiary_quality` (foundation group) and `get_observation`.
- **Registration and availability predicate:** the read tools are phase `'*'`
  (`tool-catalog.md:15`); `manage_bees` is phase `M/A/E` (Stage 1). No phase lock blocks the
  bloom window; the contract's `startDay`/`endDay` come from seeded GDD projection
  (`registry-apiary-contracts.ts:94-108`), not a caller label.
- **Handler / engine mutation:** the flowering tick in `agronomy.ts` computes
  `pollination = field.cropStand?.stage === 'flowering' ? canonicalPollinationFactor({...}) : 1`
  (`:1401-1412`) and folds it into the stand's daily quality product. Harvest completion
  recomputes `harvestPollination` (`crop-completion-harvest.ts:1323-1330`) and multiplies it
  into `settledValueFactor` (`:1377`), which prices the graded lot.
- **Scheduler / Night caller:** `createAgronomySystem` runs the per-tick field pass
  (`lat.md/crops.md:44`, `agronomy.ts`); harvest is a completed work order
  (`crop-completion-harvest.ts#applyHarvestCompletion`). Night apiary settlement reconciles
  `bloomOverlapDays` and contracts (`bees.ts:1568-1571`, `:1712-1736`).
- **Persisted state and invariants:** the factor is derived from persisted stand stage, hive
  health/population, placement factor, seams and daily weather; no caller label is trusted.
  `harvestPollinationValueFactor` refuses non-finite hive/acres/weather inputs
  (`bees.ts:694-702`).
- **Observation / alert:** `harvestExplainView` publishes `pollinationPct`
  (`observe-views.ts:3127-3131`) built from the same canonical helper (`:3219`), so the readout
  cannot drift from settlement. `get_perennial_status` has **no** pollination field — the block
  card exposes only bearing/load/care (`registry/perennial-blocks.ts:673-690`).
- **Ledger / NAV settlement:** pollination changes the **lot's value**, which is counted once
  in `inventory` by `computeNav` (`scoring.ts:838-877`). No separate pollination cash posting
  exists (the apiary fee is the cash side, Stage 1).
- **Cut-off for the orchard:** `agronomy.ts:1402` gates on `field.cropStand?.stage ===
  'flowering'`; an orchard block sets `perennialBlock` and forbids a simultaneous `cropStand`
  (`perennial-blocks.ts:424-434`, `FIELD_OCCUPIED`). `harvestBlock` never calls
  `pollinationFactor` and its grade bands (`:1017-1024`) are computed from
  `perennialBlockFactor` alone. The `apple` sensitivity row (`bees.ts:623`) is therefore dead
  data for the narrow strategy. A `harvestBeeHazardFactor` exists
  (`crop-completion-harvest.ts:255-282`) but likewise consumes annual `HarvestSprayRecord[]`
  and is not wired into `harvestBlock`.
- **Repeatability / economy:** the annual path is deterministic and idempotent (lot minting
  keyed by field/crop/year), but no equivalent orchard path exists; runtime not probed.

## Gate classification

| Gate | Status | Note |
| --- | --- | --- |
| Exposed | Pass (annual); n/a for orchard | No orchard pollination tool/field exists |
| Reachable | Pass (annual); **Fail (orchard)** | No flowering `cropStand` on a block field |
| Executed | Pass (annual); **Fail (orchard)** | Canonical factor runs only in the annual agronomy/harvest path |
| Effective | **Fail for orchard** | Fruit grade ignores hives and bloom overlap |
| Observable / recoverable | Partial | `pollinationPct` on annual fields only; block card has no pollination readout |
| Settled / durable | Pass | Annual lot value counted once in NAV |
| Repeatable / economical | **Fail for orchard** | No productive orchard cycle; runtime not probed |

**Finding owners:** F106-04, F106-01.

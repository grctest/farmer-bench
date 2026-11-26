# Stage 10 — Byproducts and manure

**Stage verdict: Fully functional** for this entity. Each layer produces 0.025 kg/day, the quantity accumulates on `HerdState.manureKg`, persists across ticks, is debited by `apply_manure` to fields with setback/capacity rules, and is distinct from bedding. Evidence class: `source-verified`; runtime not re-probed (a fixed-seed quantity persistence check is a proposed probe, not a claim).

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| 0.025 kg/head/day manure rate | source-verified | `catalog/data/animals/animals.json:15`; `calibrated-livestock.ts:72` | pass |
| `advanceHerdForTick` accumulates manure | source-verified | `livestock-tick.ts:1066, 1087`; `livestock.ts:294, 316` | pass |
| Quantity persisted across a tick / phase / year boundary | source-verified | `HerdState.manureKg` (`state/herd-state.ts:137`); `runTick` spreads state (`tick.ts:95-104`); `assertLivestock` non-negative check (`invariants-livestock.ts:265-272`) | pass structurally (runtime not re-probed) |
| Can be applied to land with nutrient content and setback/capacity rules | source-verified | `tools/registry/manure.ts#apply_manure:647`, handler `:195-626`; `manure-application.ts:425-470`; `nutrient-herd-detail.md` | pass |
| Can be sold with correct nutrient content | source-verified | catalog `manure` 2¢/kg (`products/livestock.json:195-209`); `sell_bulk_lot` tool (`manure.ts:659`); `sellLivestockProduct` accepts catalogued livestock products (`registry-livestock-sales.ts:296-311`) | partial: no automatic herd→saleable lot conversion; agent must route via bulk-lot tools |
| Bedding and manure are distinct flows | source-verified | bedding inventory `straw-bedding` draw (`livestock.ts:376-466`); `herd.manureKg` separate (`livestock-tick.ts:1066`) | pass |
| Stale bedding cannot silently convert to saleable manure | source-verified | no conversion code path; `care.lastBeddingDay` only feeds care/welfare (`care.ts:248-251`, `livestock-welfare.ts:141-149`) | pass |

## Public tool / action and exact schema

- `apply_manure` — `manure` domain, args `herdId`, `fieldId`, `manureKg|manure_kg`, `acres`, `applicationMethod|application_method` (`immediate_incorporation|incorporated_within_1_to_4_days|surface_broadcast`), snow-cover, setback and weather flags (`tools/registry/manure.ts:195-284, 647`).
- `sell_bulk_lot` — bulk-lot outlet (`manure.ts:659`).
- `get_manure_status` style readouts (tool group `manureToolEntries`, `tool-plumbing.md`).
- `manage_livestock action:inspect` returns `herd.manureKg` in herd state (`registry-livestock.ts:123-143`).

## Registration / availability predicate

`manureToolEntries` are assembled once into `TOOL_REGISTRY` (`tools/registry.ts:380-441`, `tool-plumbing.md:39-41`). `apply_manure` requires a herd with `manureKg > 0` at handler time; it is otherwise always provider-visible (not a placeholder, `registry.ts:520-522`). No special phase gate beyond M/A/E.

## Handler

`apply_manure` checks finite positive `manureKg` against `herd.manureKg`, validates acres against `field.acres`, validates application method and setback/weather conditions, then writes field applications and debits `herd.manureKg` (`tools/registry/manure.ts:200-626`).

## Engine mutation

Per tick: `manureKg = (prior) + head × (animal.daily_manure_kg_per_head / 4)` (`livestock-tick.ts:1087`, `livestock.ts:294`), where head is post-fox/pre-mortality `headAfterFox` (`livestock-tick.ts:1059-1068`). On `apply_manure`: `herd.manureKg` reduced (`manure.ts:606`), field nutrient records added with nitrogen/phosphorus/potassium content (`manure-application.ts:425-470`, `manure.ts:555-606`). The tick explicitly does not model manure handling labour (`livestock-tick.ts:1088-1089`).

## Scheduler / Night caller

Accumulation occurs in `createLivestockSystem` each phase (`livestock.ts:332`, `tick.ts:26-43`). Optional Night manure scraping exists through `applyAutomationEffect` when a serviced automation asset is present (`automation-effects.ts:246-255`), but the base loop needs no Night caller.

## Persisted state + invariants

`HerdState.manureKg`, field application records, `manure` seam (`manure-state.ts`), `manure-storage`/`manure-application` records. `manure-invariants.ts:50-51` validates positive finite application quantities; `invariants-sensing-marketing-water.ts` and `manure-invariants` are called by the hub (`invariants.ts:116-118`, `invariants.md:25-29`).

## Observation / alert

`herd.manureKg` is in the herd state returned by `manage_livestock action:inspect` and `get_herd_status`; `manureAlerts` are merged into `buildObservation` (`observe-views.ts:2152`). No dedicated manure quantity readout in `projectHerdBlocks` (it exposes reserves/products, `observe-views.ts:1564-1733`).

## Ledger / NAV settlement

Manure accumulation on the herd is quantity-only (no value), so it does not directly change NAV. `apply_manure` prices nutrient value into field state and may post costs (`manure.ts:555-626`); sale through `sell_bulk_lot` uses catalog 2¢/kg. No double count with bedding, which is a purchased `straw-bedding` inventory lot consumed nightly (`livestock.ts:419-449`).

## Exact source symbols

`catalog/data/animals/animals.json:15`; `calibrated-livestock.ts#manureForDays:104`; `livestock-tick.ts#advanceHerdForTick:536`, manure terms `:1066, 1087`; `livestock.ts#updateLivestock:175`, manure `:294`; `tools/registry/manure.ts#apply_manure:647`, handler `:195-626`, `sell_bulk_lot:659`; `engine/manure-application.ts:425`; `state/manure-invariants.ts:50`.

## Gaps

- No Critical/High/Medium finding specific to this stage. Two observations (not scored as defects): there is no automatic herd-manure→saleable-lot conversion, and no manure quantity field in the compact herd observation; both are covered by `apply_manure` and `manage_livestock action:inspect`.
- **Verification note**: a "fixed-seed tick persists the manure quantity across the phase boundary" requirement is satisfied structurally by `runTick`'s immutable state spread plus the non-negative invariant, but is labelled `source-verified`, **not** runtime-probed.

# Findings and fixes: `seed-*` / variety ids

Counts: **Critical 0 · High 0 · Medium 2 · Low 3**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| S-1 | Medium | Variety coverage gaps for five crops |
| S-2 | Low | Realism seed-SKU table is a stub |
| S-3 | Low | Canonical ranking can list the same variety id twice |
| S-4 | Medium | Economics not evidenced |
| S-5 | Low | Sugar-beet population tied to a hardcoded seeds/lb assumption |

## S-1 (Medium) Variety coverage gaps for five crops

- **Evidence:** the engine `VARIETIES` table covers 9 crops (`src/farmbench/engine/varieties.ts:30-186`) and the catalog covers 9 crops (`src/farmbench/catalog/data/varieties/varieties.json`); barley, dry bean, pumpkin, sugar beet and cover mix appear in neither.
- **Why it matters:** for those crops the agent has no variety choice at all, so the "distinct seed and variety choices" contract is only partially true.
- **Exact fix:** add at least an early and a full-season row per missing crop to `src/farmbench/engine/varieties.ts#VARIETIES` (and matching catalog rows), or publish an explicit "no variety program" marker.
- **Positive regression:** `varietiesForCrop('barley')` returns ≥2 rows and the planting tool accepts each id.
- **Negative regression:** unknown variety ids still return `UNKNOWN_VARIETY` with the available list.

## S-2 (Low) Realism seed-SKU table is a stub

- **Evidence:** `src/farmbench/catalog/data/realism/seed_skus.json` holds one placeholder rule `{ value: true }` with `estimate`/low provenance.
- **Why it matters:** SKU-level realism parameters are effectively unpublished; the loader validates a file that carries no information.
- **Exact fix:** populate per-SKU rows (or delete the domain and its loader) with source-registered provenance.
- **Positive regression:** a loader read returns per-SKU rows used by a consumer.
- **Negative regression:** an absent file still loads with documented defaults.

## S-3 (Low) Canonical ranking can list the same variety id twice

- **Evidence:** `rankVarietiesCanonical` concatenates engine and catalog rows without de-duplicating (`src/farmbench/engine/varieties.ts:293-327`); `corn_early_95rm`, `canola-early-1000gdd` and `canola-full-1100gdd` exist in both sources.
- **Why it matters:** an agent sees duplicate entries and may treat them as different choices; the sort also interleaves them unpredictably by factor.
- **Exact fix:** de-duplicate by id after mapping, preferring the catalog row (or merge fields).
- **Positive regression:** `corn_early_95rm` appears once.
- **Negative regression:** engine-only ids still appear.

## S-4 (Medium) Economics not evidenced

- **Evidence:** seed counts, population bands and variety magnitudes are provisional (`src/farmbench/catalog/seed-populations.ts:35-39, 100-105`; `varieties.json` provenance `estimate`/low); no committed fixed-seed seed/variety response exists.
- **Why it matters:** profitability cannot be claimed from source.
- **Exact fix:** add a committed fixed-seed variety-response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** a baseline variety returns less by a documented margin.

## S-5 (Low) Sugar-beet population tied to a hardcoded seeds/lb assumption

- **Evidence:** `SUGAR_BEET_SEEDS_PER_POUND = 55_000` is derived from a provisional 1 lb/ac rate (`src/farmbench/catalog/seed-populations.ts:41-46, 83`).
- **Why it matters:** if the catalog rate changes, population acceptance silently follows the old constant.
- **Exact fix:** derive seeds/lb from the catalog rate and a registered seed-count source, or register the constant as provisional with a sync test.
- **Positive regression:** changing the catalog rate changes the computed population and the band check.
- **Negative regression:** unchanged catalog → identical result.

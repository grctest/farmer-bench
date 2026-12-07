# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Entry gating and state-derived safety: `bin-entry.ts:59-124`, `drying.ts:1437-1451`.
- Risk curve and thresholds: `bin-entry.ts:141-170`.
- Loss settlement and grade overwrite: `bin-entry.ts:306-394`.
- Seeded Night explosion and combustion: `infrastructure-assets.ts:2177-2260`, `3277-3291`.
- Mycotoxin grading and wet-bin spoilage: `drying.ts:214-241`, `856`, `918-962`, `964-1010`, `310-319`.
- Tool exposure: `infrastructure.ts:454-520` (`get_bin_safety_status`), `operations.ts:601-631`
  (`bin_entry`), `storage.ts:712-732` (`manage_storage` entry).

## Stale caveats checked

- "No seeded Night dust-fire event": a seeded Night explosion exists
  (`applyStorageExplosion`, `infrastructure-assets.ts:3277-3287`). Stale.
- "Caller-supplied `crustedGrain` can suppress a denial": current code ignores caller crusting
  (`resolveBinEntrySafety`) and re-derives it from lot state (`bin-entry.ts:204-206`). Stale.

## What was not verified

- A full 365-day profit outcome.
- That a specific seed produces a dust explosion in a given year.

## Queries used

- grep `aerationEquilibriumMoisturePct|aeratedMoisturePct|heatDamageShare|relativeHumidityForDay|binEntryAllowed|recordBinEntry|binDustFireRisk|BIN_DUST_FIRE_LOSS`.
- grep `applyStorageExplosion|assertBinEntryInput|STORAGE_EXPLOSION_NIGHTLY_CHANCE_CAP|STORAGE_DUST_REFUSAL_THRESHOLD`.
- Read `bin-entry.ts` (full), `drying.ts:130-259`, `:640-805`, `:800-999`, `:1380-1539`, `:1720-1809`,
  `infrastructure-assets.ts:1990-2119`, `:2160-2249`, `:3260-3292`, `infrastructure.ts:70-109`,
  `:440-520`, `operations.ts:590-639`, `storage.ts:695-732`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 2 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Verdict: **Partially functional**.

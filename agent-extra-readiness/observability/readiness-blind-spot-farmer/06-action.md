# Stage 6 — Action

## Question

Can the tool named (or implied) by readiness actually resolve the due chore and settle it in state?

## Intended contract (docs)

`lat.md/community-welfare.md#Animal care` lists `feed`, `water`, `bedding`, `clean`, `vaccinate`, `deworm`, `foot_trim`, `shear`, `inspect`, `vet`, `dispose` as husbandry actions; `lat.md/tool-catalog.md#Field and animals` registers `husbandry_task` and `manage_livestock` for animal care.

## What works

- `husbandry_task` genuinely settles a chore. Seed-1 probe: after `due=[feed, feed_reserve_empty, water_reserve_empty]`, calling `husbandry_task task=feed` returned `OK`; `care.lastFedDays` moved `3 → 0` and the `feed` reason was removed (`animal-care.ts:262` calls `recordCareTask`; result carries fresh `careStatus` at `:485-489`). `manage_livestock action=feed` also credits feed reserve from inventory (`registry-livestock.ts:444,494`); `action=water` fills water reserve (`:1127,1168`).
- The tool is exposed and available once a herd exists (`animal-care.ts:204-216`, prerequisite `livestock`).

## What is broken or missing for an AI agent

Readiness names **no tool**, so the agent must guess. When it guesses by using the literal `due` string, three of five reasons are dead ends:

| `due` string (readiness) | `husbandry_task task=<string>` | Correct enabling call | Named by readiness? |
|---|---|---|---|
| `feed` | `OK` | `husbandry_task task=feed` | no |
| `water` | `OK` | `husbandry_task task=water` | no |
| `inspection` | **`VALIDATION_ERROR`** | `husbandry_task task=inspect` | no |
| `feed_reserve_empty` | **`VALIDATION_ERROR`** | `manage_livestock action=feed` | no |
| `water_reserve_empty` | **`VALIDATION_ERROR`** | `manage_water` / `manage_livestock action=water` | no |

Seed-1 task-name probe: `due=[inspection, feed_reserve_empty, water_reserve_empty]`, literal calls returned `VALIDATION_ERROR` for all three. Root cause: `careStatus` pushes reason codes `inspection`/`*_reserve_empty` (`care.ts:237-245`) that are not in `CARE_TASKS` (`care.ts:14-26`), while `husbandry_task` validates against `isCareTask` (`animal-care.ts:236-247`). The published `careDutyCoverage()` helper that maps duties→tasks has no live caller (Stage 2), so nothing bridges reason → tool in production.

## Fix

1. Emit canonical chore names plus an explicit `tool`/`args` pair in `HerdCareObservation`, e.g. `{chore:'inspect', tool:'husbandry_task', args:{task:'inspect', herdId}}` or `{chore:'refill_feed', tool:'manage_livestock', args:{action:'feed', herdId}}`.
2. Wire `careDutyCoverage()` into that mapping so duty reasons resolve to the correct task(s).
3. Alternatively make `isCareTask` accept aliases (`inspection→inspect`, `feed_reserve_empty→manage_livestock:feed`) so a literal `due` string is always dispatchable.

## Evidence citations

`src/farmbench/engine/care.ts#CARE_TASKS:14-26`, `#careStatus:237-245`; `src/farmbench/tools/registry/animal-care.ts#husbandry_task:204-216,236-247,262,485-489`; `src/farmbench/tools/livestock/registry-livestock.ts:444,494,1127,1168`; seed-1 probes `probe.ts` `stage6_action` and `probe-task-name.ts` (`due`, `literal_reason_as_task_results`); `lat.md/community-welfare.md#Animal care`, `lat.md/tool-catalog.md#Field and animals`.

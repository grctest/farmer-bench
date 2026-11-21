# Stage 2 — Preparation (prepped vs baited multipliers and costs)

## Intended behavior (design)

`lat.md/crop-operations#Crop operations#Hauling and storage` says `BIN_PREP_MULTIPLIER_PREPPED` / `BIN_PREP_MULTIPLIER_BAITED` scale spoilage by preparation. `src/farmbench/engine/storage-logistics.ts:13-25` publishes the constants: fresh prep ≤180 days, `PREPPED = 0.6`, `BAITED = 0.45`, `UNPREPPED = 1.0`, cost `BIN_PREP_COST_CENTS = 2,500`, `BIN_PREP_OWNER_HOURS = 2`. An agent should be able to sweep/bait an empty bin and thereby cut nightly spoilage.

## What works now

- The constants and resolver exist and are bounded: `BIN_PREP_FRESH_DAYS`, `BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED`, `binPrepSpoilageMultiplier()` (`src/farmbench/engine/storage-logistics.ts:13-75`). Absent/partial/stale/future prep returns 1.0.
- The tool is registered with a usable schema: `manage_storage action=prep_bin` (`src/farmbench/tools/registry/storage.ts:241-382`) checks the structure exists, is bu-capacity, is empty-ish (`BIN_PREP_EMPTY_FRACTION`), has cash and ≤16 owner hours, posts a balanced `storage`/`cash` ledger entry (`:323-339`) and stamps prep state (`:341-352`). Fallback schema exposes `structureId`, `baited`, `action` (`src/farmbench/tools/input-schema-fallbacks.json`), so a native tool-caller can send the arguments.
- **Probe (`F-01`, seed 1):** `prep_bin {structureId:'grain_bin_hopper', baited:true}` → `OK`, `costCents:2500`, `ownerHours:2`, `preppedDay:1`; `baited:false` and default (`baited:true`) also succeed and re-stamp. Re-prepping is allowed (no "already prepped" guard).

## What is broken / missing now

- **BS-01 (High, still-open): the multiplier is inert on the default run.** The only live caller of `binPrepSpoilageMultiplier` is the Night shrink pass in `src/farmbench/engine/market-system.ts:217-219`, and it is gated: `prepGated = (runConfig?.rulesetId ?? 'standard') === 'realism_v1'` (`:196-197`). On a standard seed-1 run the multiplier is forced to `1`, so prep/bait changes nothing about spoilage. A second caller, `poorPrep` (`:229-232`), is likewise behind `prepGated`. This matches the documented "bin prep cuts it in realism_v1" notice text (`market-system.ts:178`) but wholly defeats a standard-ruleset storage steward.
- **Probe A/B:** standard — baited-prepped 5,000 bu lot and unprepped 5,000 bu lot both shrank 5,000→4,985 over three nights; `realism_v1` — prepped 5,000→4,994, unprepped 5,000→4,985. The benefit exists only when the operator opts into `realism_v1` (out of the persona's default seed-1 surface).
- Prep freshness decays after 180 days (`BIN_PREP_FRESH_DAYS`), but an agent cannot read prep state (stage 1 / BS-03), so it cannot tell when to re-prep.
- Cost is a flat provisional 2,500¢ with no size scaling; `baited` defaults to `true` when omitted, which is undocumented at the tool description level.

## Exact fixes

1. Remove the `prepGated` rule in `src/farmbench/engine/market-system.ts:196-219` — apply `binPrepSpoilageMultiplier(structure, clock)` on all rulesets (standard included). To preserve standard golden hashes, make it an explicit run config/profile rather than a silent ruleset gate, and document the standard-run effect in `lat.md/crop-operations#Hauling and storage`.
2. Expose prep state through `get_storage_status` (stage 1 fix) so the 180-day freshness rule is actionable.
3. Advertise `prep_bin` as a profit lever with expected shrink reduction (`src/farmbench/engine/profit-opportunities.ts`).

## Verified working (F-01)

`prep_bin` is exposed, reachable, charged, and a real mutation; the spoilage constants are well-formed. The defect is purely the ruleset gate on the *effect*, not the action.

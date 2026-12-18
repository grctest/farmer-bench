# Consequence audit — grape vineyard block

Scope: one `grape` perennial block, labelled **Vineyard** (`PERENNIAL_PROFILES.grape`). A vineyard id is an engine block id, **not** a catalog `CROP_IDS` entry: `CROP_IDS` (`src/farmbench/catalog/schemas.ts#CROP_IDS`) is the closed 17-id annual/flower list and does not contain `grape`. The audited entities are the profile, the block on `field.perennialBlock`, its NAV structure `PERENNIAL-<fieldId>`, the care actions, harvest, and the `FRUIT-<fieldId>-<year>` lot.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat analysis for seeds `2` and `3` is seed-noise-only: `perennialBlockFactor` draws `uniform(seed, 'agronomy.yield_noise', day, phase, 0)`) |
| Ruleset | `realism_v1` (the sole engine ruleset; the prompt's `standard` label is the default selection) |
| Opening scenario | `standard` canonical opening (`F-001`, 40 leased acres, cash 10,000,000¢, operating line 5,000,000¢) |
| Observability / livestock detail | `full` / `herd` (prompt default; the engine's own default is `individual`, irrelevant to a block field) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for multi-year claims; the bearing analysis shows grape needs a **third** crop year (1,095 days) |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime probing | **None.** No public-dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Evidence classes used below: **source-verified** (read in `src/farmbench/**`), **committed-artifact** (read in `lat.md/`, `README.md`, `CHANGELOG.md`), **runtime-probed** (none), **historical** (prior `prompt_results/` reports, treated as leads only).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** Establishment, the NAV structure, paid prune/thin, harvest gating, grade→lot value, sale, refusal, paid disposal, removal at resale basis, owner-hour charging and prune/frost alerts are implemented and internally consistent. Confirmed gaps: the block's NAV structure has no repair path; the harvest tool bypasses the block-aware frost gate (which has no caller); disease pressure has no reachable writer; the skipped-year writer has no caller; a thin that is skipped has no consequence because crop load starts at target; advisory yield records can evict real harvest records; refused fruit lots stay in NAV; and the lien guard covers the sale but not donation or disposal.
- **Economic result: Not functional inside the 365-day scored horizon.** A newly established grape block bears at age 3, i.e. in the third crop year (day 731+). A 365-day run, and even a 730-day run, can produce no grape fruit lot. At the canonical opening the 40-acre establishment costs 88,000,000¢ (2,200,000¢/acre) against 10,000,000¢ cash plus a 5,000,000¢ operating line, so the Vineyard is not establishable at the opening without a much larger credit path than the opening provides. The payback readouts disclose this (`get_perennial_profiles.noMonetizationPath`, `get_perennial_status.paybackBeyondHorizon`), so it is a disclosed capital sink, not a hidden promise.

## Per-entity coverage

Each row carries an explicit verdict for all eight required dimensions. `Pass` = implemented and consequential in source; `Partial` = implemented with a named gap; `Fail` = no consequence reachable in a canonical run.

| Entity / id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `grape` | Pass (no catalog id; block-only) | Partial (`chillHours` unconsumed) | Partial (`ROTATION_PATHOGEN_HOST_GROUPS.grape = orchard_replant`) | Pass (immutable table) | Pass (`get_perennial_profiles`) | n/a | Partial (provisional hardiness −2 °C disclosed) | Pass (no settlement of its own) |
| Block `PERENNIAL-<fieldId>` | Pass (ledger + structure + block posted once) | Pass (0.5 condition/month wear; storms/fire) | Pass (NAV structures bucket; equipment ledger) | Pass (block + structure survive rollover) | Pass (`perennialBlockView`, alerts) | Fail (no `repair_structure` path) | Partial (salvage at resale only) | Partial (stranded `equipment` residual) |
| Care `prune`/`thin` | Pass (ledger + care stamps) | Pass (×0.85 unpruned; overload term) | Pass (owner-hour cap; factor at harvest) | Pass (season/year stamps) | Partial (`nextTool` can be out of window) | Pass (paid prune clears injury) | Pass | Pass (once per season/year; labor/cash) |
| Harvest `grape` | Pass (inventory lot + yield record) | Pass (0.6–1.2 clamp; biennial) | Pass (lot → sale → cash; history → successor) | Pass (history ≤4; field harvest mark) | Pass (harvest alert after day 170) | Partial (no frost override gate; no harvest cost) | Partial (sample grade still valued) | Pass (once per year; duplicate lot guard) |
| Fruit lot `FRUIT-<fieldId>-<year>` | Pass (minted at harvest) | Partial (no cold-chain decay) | Pass (sale consumes lot; cash) | Pass (lot persists until sold/disposed/donated) | Pass (status/exit code) | Pass (`dispose` 2,500¢) | Partial (lien on sale only; refusal by grade) | Pass (book-value sale; no double sale) |

## Coverage caveats

- The prior reports in this folder are historical leads only; every claim here was re-derived from current source and current `lat.md/`.
- `lat.md/` was read across its top-level files; the two large UI documents (`web-client.md`, `operator-dashboard.md`) were consulted only where they mention perennial/vineyard surfaces, since UI projection is not a settlement path.
- No runtime probe was authorized, so no dispatcher success, hash or seed-2/3 execution is claimed. Arithmetic is source-derived (integer cents), not measured.
- The prompt suggests 730 days for bearing claims. For `grape` that is **not enough**: `harvestBlock` computes `age = clock.yearIndex - establishedYearIndex + 1` and rejects `age < bearingAgeYears (3)`, so a block established in year 0 first bears in year 2 (day 731+). 730-day evidence reaches only age 2 and must report `NOT_BEARING`.
- Establishment affordability is computed on the canonical opening field `F-001` (40 acres). A smaller field would change the arithmetic but no opening or public tool creates one.
- The `grape` chill-hours field, the block disease seam and the block structure are code-level records, not catalog entries; no catalog quote for fruit exists, by design.

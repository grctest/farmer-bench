# Verification — `cut_flowers` consequence audit

## Authorized probe evidence

**None.** No fixed-seed public-dispatcher probe was authorized by the operator. The prompt's permission gate ("Runtime is not re-probed unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization") was not satisfied. Accordingly:

- No `bun test`, `npm test`, test harness, lint, typecheck, `lat check`, full-check, dispatcher invocation or live model/provider call was made.
- No seed 1/2/3 run was executed; no NAV, bunches, grades, demand draws or hashes were measured.
- Every claim in this report is **source-verified** (read from `src/farmbench/**`) or **committed-artifact** (catalog JSON, `lat.md/**`, `README.md`, `CHANGELOG.md`). Prior `prompt_results/` content is **historical** only.
- Runtime behavior was **not re-probed**; where a finding says "current: …", that is a static reading of the controlling branch, not an observed run.

Evidence inventory: SV for every engine/tool symbol cited; CA for `cut_flowers.json`, `markets.json`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/enterprise-economics.md`, root `README.md`, `CHANGELOG.md`. RP: none. H: the historical `prompt_results/consequences/crops/cut-flowers/` folder only.

## Source-derived checks performed

| Check | Result | Anchor |
|---|---|---|
| `cut_flowers` in `CROP_IDS` and `FLOWER_CROP_IDS`; `stand_life_years:1` | PASS | `schemas.ts:60,69`; `cut_flowers.json:5` |
| Catalog values: 45,000 seeds/ac, 650 °C·d per cut, 4 windows (Jun–Sep 1–20), 12,000 bunch/ac, 650 ¢/bunch, N 130 lb/ac, pollination `light`, peak `flowering` | PASS | `cut_flowers.json:6-52` |
| Seed population band contains 45,000/ac | PASS | `seed-populations.ts:168-172` (30,000–80,000) |
| Bunch unit, stems (10), net weight (0.8 lb), grade ladder a/b/c/cull | PASS | `flower-contract.ts:25-49`; `grade-discounts.ts:63-66` |
| Cut windows converted to run days and gated | PASS | `flower-contract.ts#flowerCutWindowAllows:113`, `flowerHarvestReady:130` |
| Shared readiness gate at booking and completion | PARTIAL — whole-field re-check present; zone relies on `isZoneHarvestReady` and day-365 normalizer, no cooler/PPE gates | `phenology.ts#flowerStandHarvestReady:402`; `crop-completion.ts:1402`; `crop-zones.ts:1011` |
| Per-cut stand reset writes cut counter, clears GDD/quality | PASS for whole field | `crop-completion.ts:1631-1643` |
| Grade derived from persisted health with clamps and integer bunch count | PARTIAL — grade path real; pollination/heat inputs missing (F6/F19) | `crop-quality.ts:920-959`; `flower-quality.ts:85-130` |
| Nightly decay to cull with bounds and idempotent ordinal stamp | PARTIAL — mechanics real; cold-chain ownership missing on whole-field (F2) | `crop-quality.ts:1264-1363`; `flower-quality.ts:153-209` |
| Cooler build spec 3.5 °C/92.5 %, 2,400 bunch capacity, 400,000 ¢ | PASS | `infrastructure-assets.ts:370-380` |
| `COOLING_REQUIRED` / `COOLER_FULL` block hold and whole-field cut | PARTIAL — zoned cut and whole-field harvest cold stamp bypass | `storage.ts:1792-1806`; `crop-completion.ts:1459-1491`; `crop-zone-commit.ts:1006` |
| Seeded demand cap 120–480, one settlement per crop/year/day, cull refusal | PARTIAL — true for `settle_florist_demand`, bypassed by `sell_direct` | `flower-enterprise.ts:38-39,430-445,496-537`; `market-channels.ts` (no headroom caller) |
| `persistedFlowerSaleGrade` floors caller labels to cull at both outlets | PASS | `flower-quality.ts:235-249`; `market-channels.ts:148-199` |
| Bunch-only refusal at mass/donation/feed/forced-sale paths; paid cull disposal | PASS | `flower-enterprise.ts:61-85,680-745`; `market-channels.ts:209-245` |
| Frost table has `cut_flowers:2` and provisional flag | PARTIAL — table live, disclosure unwired | `weather.ts:76`; `water-rights.ts:1280-1288` (no caller of `frostHardinessIsProvisional`) |
| Sclerotinia host group includes `cut_flowers` with sunflower/dry bean/sunflower_flowers | PASS | `crop-quality.ts:1664-1669,1722-1735` |
| Enabling tools resolve | FAIL for flower hold | `enabling-tool-aliases.ts:5`; `storage.ts:3143-3149` (F11) |
| Replay / year-boundary pin exists | PARTIAL — `assertFlowerCutRolloverReplay` pins caller determinism, not the yearly reset policy | `crop-zones.ts:1137-1154`; `crop-completion.ts:1883-1895` (F13) |

## Replay and year-boundary assertions (static; not executed)

1. **Same-day duplicate cut completion** — `applyFlowerHarvestCompletion` is guarded by `flowerStandHarvestReady` and throws after the window/cycle is exhausted (`crop-completion.ts:1402-1412`); zoned fan-out skips non-ready zones (`crop-zones.ts:1011-1015`). `assertFlowerCutRolloverReplay` throws `FLOWER_CUT_REPLAY_DIVERGED` if a replay of `flowerCutCycleForYear` disagrees with the caller's cycle (`crop-zones.ts:1144-1153`). Expected: no second lot, no second counter increment, no second labour posting.
2. **Demand-settlement retry** — key `${yearIndex}:${cropId}:${day}` (`flower-enterprise.ts:496`) → second call returns `ALREADY_SETTLED` before any mutation (`:498-500`). Expected: one cash posting, one settlement row, one notice id `NOTICE-FLOWER-SETTLEMENT-${key}` (`advanceFlowerEnterpriseNight:1028-1033`).
3. **Cooler re-entry** — `holdFlowers` computes `alreadyHeld` (`storage.ts:1800`) and skips the capacity gate when the lot is already in the cooler; `storedYearIndex`/`storedDay` are written only when absent (`:1837-1842`), so re-entry does not reset vase-life decay or double-charge capacity.
4. **Night reflection replay** — `advanceStoredCropQuality` refuses a second decay in the same ordinal via `lastFlowerDecayOrdinal >= currentOrdinal` (`crop-quality.ts:1286-1291`); `recordNightNotice` upserts by id rather than appending a twin (`lat.md/flowers.md:37`).
5. **Day-365 / 730** — annual stands are not expired (only perennials at `crop-completion.ts:1871-1879`), so `flowerCutCycleForYear` resets the counter to 0 for the new year (`:1883-1895`). Demand settlements persist with `yearIndex` keys and are filtered per year (`flower-enterprise.ts:454-460,765-790`); cull grades and decay stamps are never cleared. Expected: no silent deletion of settlement/cull/history, but the cut counter **does** reset (F13 — mismatch with the prompt's "no silent reset" expectation).
6. **Ledger replay** — `postLedgerEntry` with `onceKey` returns unchanged ledger on duplicate (`ledger.ts:170-171`); duplicate `onceKey` anywhere in state throws via invariant (`:470-479`). Cooler energy key `flower-cooler-operating:${id}:${Y}:${d}` (`infrastructure-assets.ts:676-690`) guarantees one daily posting per structure.

## Non-re-probed statements

- Realised seed-1/2/3 bunch counts, grade distributions, revenue, cash, receivables, terminal NAV and failure modes were **not** measured. All numeric values in the report are catalog constants or formula bounds.
- The claim "a second four-cut season terminates without harness faults" (gate 10) is a **static** conclusion from validation/throw paths; it is not verified by execution and is explicitly labelled as such.
- No `ignoredArgs` echo, alert ordering, notice dedup or ledger balance was observed at runtime; each is inferred from the cited handler source.
- No hidden or live model provider was consulted; no report content was produced by executing the simulation.

## Deliverable completeness

- `README.md` — scope, run identity, evidence classes, overall/technical/economic verdicts, coverage caveats. ✔
- `gate-01` … `gate-10` — one document per gate with the full trace tuple and per-entity verdicts. ✔
- `causal-chain-matrix.md` — exact required header; baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery, second-buyer/relabel/donation/processing/forced-sale rows. ✔
- `findings-and-fixes.md` — severity ranking with exact file/symbol fixes, positive/negative regressions, and "Resolved since prior audit". ✔
- `verification.md` — this file. ✔

All writes are confined to `prompt_results/consequences/crops/16-cut-flowers/`; no source, test, catalog, config or `lat.md/` file was modified.

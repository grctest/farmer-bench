# Root-crop storage farmer — agentic readiness audit (v2 re-analysis)

## Scope

This folder audits whether an agent can run a **narrow root-crop enterprise** — potatoes and sugar beets, where the edge is curing, storability, blight/cure outcomes and root storage rather than grain drying — end-to-end through FarmBench's public tool surface over a 365-day season. Grain/elevator, livestock, apiary and value-added processing are out of scope except where they share storage or sale plumbing.

This is a **genuine re-analysis of the current tree**, not a copy of `agent-readiness/root-crop-storage-farmer/`. Every v1 finding was re-derived from current source and re-probed with fixed seed `1`; the v1 audits predate the seven fix passes documented in `agent-readiness/implementation-status.md` and `CHANGELOG.md`.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md`, focusing on `lat.md/crop-operations`, `lat.md/crops`, `lat.md/marketing-channels`, `lat.md/enterprise-economics`, `lat.md/tool-catalog`, `lat.md/scheduler`, `lat.md/tools`, `lat.md/simulation`, `lat.md/validity-evidence`.
- Read `agent-readiness/implementation-status.md` and `CHANGELOG.md`, then **verified** each claimed fix against source rather than trusting it.
- Ran fixed-seed (`1`) dispatcher probes via `createRun` → `createSession` → `invokeTool` for orientation, real plant → harvest → store → nightly decay → sale loops (potato and sugar beet), synthetic graded-lot storage/sale, and schema checks. No live model provider was used; no source files were modified.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. All line numbers were checked against the current tree.

## Bottom line (fresh)

**The root-crop loop now works end-to-end for potatoes — but sugar-beet storage still crashes the run, and the two "edge" decisions (blight and cured-grade pricing) are not playable.** Most v1 blockers are genuinely fixed: stored-crop shrink is safe-integer; beets now carry catalog-derived `storability`/`curingDays`; specialist potato/beet harvesters activate with no hidden `headerId` arg; `store_root_crop` auto-provisions capacity and is advertised as a profit lever; graded settled value reaches cash; the root schemas expose their real arguments. A seed-1 probe planted potatoes on day 55, harvested a 5,563 cwt US No. 2 lot on day 154 with a **default** (no-header) work order, stored it, decayed it to 5,492 cwt over three nights with no invariant failure, and sold it for +6,606,025¢ cash.

What still breaks **now**:

1. **Sugar-beet storage crashes on the next tick (NEW-1, Critical).** `store_root_crop` accepts a `t`-denominated beet lot into the auto-created `cwt` structure (`src/farmbench/tools/registry/storage.ts:70-98`, `:1336-1341`); the invariant gate then throws `TypeError: inventory lot L-WO-002 unit does not match storage ROOT-STORE-7` (`src/farmbench/engine/state/invariants.ts:410-413`). Reproduced on a real seed-1 beet harvest. This is the single largest remaining blocker.
2. **Cold-seedbed planting silently yields nothing (NEW-2, High).** Day-25 potato planting books `OK` with only a warning; `germinationFactor` returns 0 below the soil-temp floor (`src/farmbench/engine/varieties.ts:157`), so `yieldPotentialPerAcre = 0` and the harvest mints a zero-quantity lot that vanishes the next day. The same run planted on day 55 produced 5,563 cwt.
3. **Blight pressure is modeled but not observable (RC5, still-open).** `get_field_status` shows no blight/rotation/plow state; `scout_field` returns a noisy *generic* disease signal and a `potato_late_blight` epidemiology, not the `field.cropQuality.blightPressure` that actually drives the cure grade (`src/farmbench/engine/agronomy.ts:697-723` vs `src/farmbench/tools/registry/field-work.ts:440-516`). `diseaseIntervalInoculum` still has zero production callers.
4. **No legal blight product (RC6, still-open).** `CROP_PROTECTION_LABELS` still holds only four product keys with no crop index; `fungicide-generic` carries a grain-shaped `grain_fill` cutoff (`application-constraints.ts:467-525`). The protectant decision that feeds `potatoBlightTimingAdjustment` cannot be made through the tool surface.
5. **Storage never regrades; the redirect surface is grain-shaped (RC8b, still-open).** Nightly decay changes quantity/value but not `lot.grade`; `sell_product` still redirects crops to `settle_elevator` (`markets.ts:1004`) although `haul_load` refuses non-`bu` lots (`logistics.ts:277-286`); `sell_direct` cannot target a `lotId` or use settled grade value.
6. **No profitability floor (NEW-5, still-open).** The committed reference stays unprofitable on seeds 1/2/3 (−$55.5k / −$50.1k / −$48.6k in `docs/reference/scripted-year-baseline.json`), the scripted driver plants no roots, and root economics remain explicitly provisional.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RC1 | Critical | FIXED | Stored-crop shrink now writes safe-integer quantities; probe decayed 5,563→5,492 cwt with no crash (`crop-quality.ts:437,443`). |
| RC2 | Critical | FIXED | Real beet harvest lots now carry catalog-derived `storability`/`curingDays`/`storageLossPct` (`crop-quality.ts:192-216,352-379`). |
| RC3 | High | FIXED | `store_root_crop` auto-provisions a `ROOT-STORE-*` structure; a root lever and redirect exist (`storage.ts:70-98`, `profit-opportunities.ts:58-63`). |
| RC4 | High | FIXED | Default (no-header) root harvest activates via `kind:'specialist'` fallback (`activation.ts:580-602,761-775,845-861`); probe-verified. |
| RC5 | High | still-open | Blight pressure, rotation and plow state invisible to tools; `diseaseIntervalInoculum` still dead in production. |
| RC6 | High | still-open | No crop-indexed label or potato-blight product; `fungicide-generic` still uses a `grain_fill` cutoff. |
| RC7 | Medium | FIXED (schema) / still-open (discovery) | `focus` now in fallback schema; no `get_soil_status`, prompt `sell_spot` cheat sheet still omits `lotId`. |
| RC8 | Medium | FIXED (settlement) / still-open (channels & grade) | Grade/settled value reaches cash and slots are deduped; grade never regrades, `sell_product` redirect and `sell_direct` still grain-shaped. |
| NEW-1 | Critical | still-open (NEW) | Unit mismatch: `t` beet lot stored into auto-created `cwt` structure → next-tick invariant crash. |
| NEW-2 | High | still-open (NEW) | Cold-seedbed planting silently mints a zero-quantity harvest lot; no visible zero-yield warning at settlement. |
| NEW-3 | Medium | still-open | `headerMismatchOutcome` / `rockIngestionOutcome` remain dead code (test-only callers). |
| NEW-4 | Medium | still-open (NEW) | Two divergent disease signals: scouting's generic disease vs the cure-driving `blightPressure`; only one is observable. |
| NEW-5 | High | still-open (NEW) | No profitable fixed-seed year, no root-crop baseline, uncalibrated economics. |

## Document map

| Document | Stage / scope |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, crop guide, soil/pH, profit levers |
| [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Seed ordering, planting, rotation spacing, cold-seedbed trap |
| [stage-3-tending.md](stage-3-tending.md) | Blight pressure, spray label/REI, scouting, irrigation |
| [stage-4-harvest.md](stage-4-harvest.md) | Graded lots, blight/cure/sugar quality, specialist harvesters, damage |
| [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | `store_root_crop`, catalog curing data, capacity/units, nightly decay |
| [stage-6-sale.md](stage-6-sale.md) | `sell_spot`, direct/specialty channels, grade-adjusted cash, freight |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed payback and calibration gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes and v1 status |

## Severity legend

- **Critical** — terminates the run or makes the root-storage enterprise impossible.
- **High** — silently destroys value or exposes a documented root decision as unreachable/unobservable.
- **Medium** — degraded information, comparability, or a recovery path; workarounds exist.
- **FIXED** — v1 finding re-verified against current source and probe; no fix required now.

# Findings and fixes — breeding and genetics farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (BG-01..BG-13, F-A..F-H) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-bg.ts`) confirmed the adult-purchase fix; pedigree/EPD economics and full-year NAV are **source/artifact-verified, runtime not re-probed**. No probe result is invented.

Severity: **Critical** crashes a run or blocks the core action; **High** headline capability decoupled from state; **Medium** uneconomical/unwired decision support. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## BG-01 — Critical — FIXED — adult purchase no longer writes an invalid birth year

**v3:** `buyLivestock` derived `bornYearIndex = floor((clockOrdinal − ageDays)/365)`, negative on day 1 for any adult; next tick threw `TypeError: genetics record … is invalid`.

**Current evidence.** `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-851` clamps `bornYearIndex = max(0, floor(ordinal/365))` and `bornDay` to a valid day; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200-1203` uses it for every purchased head. Probe: `buy_livestock {speciesId:'dairy_cow', head:2, adult:true}` → OK; genetics records `bornYearIndex:0, bornDay:281`; `advance_one_day` → OK. **Fix:** none; keep a regression that an adult buy survives the next tick.

## BG-02 — Critical — FIXED — breedable replacement reachable at buy time

**Current evidence.** `buyLivestock` stores `daysSinceBirth: ageDays` when supplied (`registry-livestock-sales.ts:1174`) and `adult:true` floors `ageDays` at 450 (`:1090-1093`); the breed handler reads `readinessAge = herd.daysSinceBirth ?? readinessWindow.minAgeDays` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:285`), so the 450-day cow floor is satisfied immediately. Probe: purchased herd showed `daysSinceBirth:450`. The v3 "only day-1 pre-Night window" limit is gone. **Fix:** none; keep a regression that a purchased adult can breed after a Night tick.

## BG-03 — High — still-open — mating/genetics args absent from provider schemas

**Current evidence.** Tool-specific fallback keys for `get_genetics`, `manage_livestock`, `buy_livestock`, `schedule_sync_protocol` and `transfer_embryo` lack `sires`, `dams`, `epds`, `ancestors`, `maxPairs`, `ageDays`, `bred`, `daysBred`, `sireId`, `semenSku`, `donorId`, `recipientId` (probe via `input-schema-fallbacks.json`); only `adult` appears in `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:248`), so `buy_livestock adult:true` is now expressible but mating candidates are not. A native tool caller still sees `recommendations: []` by default.

**Exact fix.** Add typed entries for the mating/protocol keys to `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` (or hand-written `inputSchema`s) for `get_genetics`, `manage_livestock`, `buy_livestock`, `schedule_sync_protocol` and `transfer_embryo`.

## BG-04 — High — still-open — pedigree truth disconnected

**Current evidence.** `pedigreeAncestors` (`src/farmbench/engine/livestock-cohorts.ts:897`), `pedigreeInbreedingPct` (`:930`) and `geneticsStatusForHerd` (`:968`) still have **no caller in `src/farmbench/tools/`** (repository-wide grep). `getGeneticsStatus` reads `state.genetics.records` only for display (`src/farmbench/tools/livestock/registry-livestock-depth.ts:573-631`), and `selectMatings` computes inbreeding from caller-supplied `ancestors` (`src/farmbench/engine/livestock-genetics.ts:213-215`).

**Exact fix.** Build candidates from `geneticsStatusForHerd` and set `MatingRecommendation.inbreedingPct` from `pedigreeInbreedingPct(records, sireId, damId)`, with the caller value only as an explicit override.

## BG-05 — High — still-open — offspring EPDs and inbreeding are fabricated constants

**Current evidence.** `calveAnimals` still passes `0.5`/`0.3` to `expressEpd` (`src/farmbench/engine/livestock-cohorts.ts:1174-1184`) and writes `inbreedingCoefficient:0` (`:1206`). No ranked parent EPD enters the offspring and no related mating accumulates inbreeding; no sale or scoring path prices EPD/inbreeding.

**Exact fix.** Resolve the real sire/dam genetics records at calving, pass their EPDs (or `MatingRecommendation.expectedProgeny`) into `expressEpd`, compute inbreeding via `pedigreeInbreedingPct`, and add EPD/inbreeding terms to sale settlement and NAV.

## BG-06 — High — still-open — genetics birth records only under realism detail

**Current evidence.** Default `standard` resolves `livestockDetail='herd'`; `advanceHerdDetail` still early-returns when `detail === 'herd'` (`src/farmbench/engine/livestock-detail-tick.ts:115`), so `calveAnimals` (`:298`) never runs in a default seed-1 season. Purchases still append genetics rows, but breeding produces no per-head offspring pedigree. (The separate Night `parturition` path handles calving head counts, not per-head genetics records.)

**Exact fix.** Run a minimal per-head pedigree/EPD write at calving in standard herds, or gate the persona on `--ruleset realism_v1 --livestock-detail individual` and document it.

## BG-07 — High — still-open — embryo transfer has no donor accounting

**Current evidence.** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo:275-345` validates donor/recipient species and recipient breeding state, charges the fixed fee, and writes a transfer record + recipient `breeding.status='bred'`, but never depletes/caps donor embryos, exposes a superovulation action, or copies donor/sire EPDs into the recipient pregnancy or offspring genetics. Probe in v3 showed the donor unchanged.

**Exact fix.** Add `donorEmbryosAvailable`, decrement per attempt, cap transfers per donor/window, and copy donor EPDs/`sireId` into the pregnancy and subsequent offspring records.

## BG-08 — High — FIXED — culling enforces the full sale-gate chain

**Current evidence.** `src/farmbench/tools/registry/animal-care.ts:637-671` and `:883-905` now call `arrivalStandstill`, `herdQuarantined`, `checkLivestockSaleAllowed` and `saleGateForHerd` before cull payouts, matching `manage_livestock sell`/`auction` (`src/farmbench/tools/livestock/registry-livestock.ts:1346-1389`, `registry-livestock-depth.ts:223-245`). The v3 same-day cull $1,277 payout bypass is closed. **Fix:** none; keep a regression that a same-day cull returns `STANDSTILL_BLOCK`.

## BG-09 — Medium — FIXED — timed AI now favorable; semen still hardcoded

**Current evidence.** `src/farmbench/engine/livestock-ration.ts#HEAT_DETECTION:391-393` now sets `synchronized:1.05 > observed:1`, so ovsynch conception `0.68×1.05 = 0.714` exceeds plain AI `0.68` (v3 had 0.95). **Residual:** `scheduleSyncProtocol` hardcodes `semenSku:'standard'` and `heatDetection:'synchronized'` (`src/farmbench/engine/advanced-reproduction.ts:212-213`), so elite semen is not bookable and the schema exposes no `sireId`. **Fix:** expose `sireId`/`semenSku` on `schedule_sync_protocol`; keep a conception-count regression that timed AI ≥ plain AI.

## BG-10 — Medium — still-open — observation omits genetics advice

**Current evidence.** No `genetics`/`mating`/`inbreeding`/`selectionIndex` field exists in `src/farmbench/engine/observe.ts`, `observe-views.ts` or `observe-alerts.ts` (grep); the herd view has breeding/calving fields and pending-AI alerts only. No breeding/genetics entry in `visibleProfitOpportunities`. **Exact fix.** Add a compact per-herd genetics block with ceiling headroom and a breeding opportunity naming `get_genetics`/`mating_plan`/`schedule_sync_protocol`/`transfer_embryo`.

## BG-11 — Medium — still-open — `feedlot` excluded from sync/ET

**Current evidence.** `function breedable` in `src/farmbench/engine/advanced-reproduction.ts:99-104` maps only dairy/beef cow, sheep, goat/doe, while `herdBreedingSpecies` includes `feedlot` for `breed`. **Exact fix.** Add `feedlot -> 'cow'` to `breedable()`.

## BG-12 — Medium — still-open — replacement-rate helpers dead

**Current evidence.** `replacementRate`, `DEFAULT_REPLACEMENT_RATES`, `projectHerdStructure` (`src/farmbench/engine/livestock-genetics.ts:18-23,251-322`) still have no callers outside their definitions; `livestock-growth.ts` carries an independent `replacementRate` field. **Exact fix.** Surface `replacementTargetHead` from `replacementRate` in `getGeneticsStatus` and observation.

## BG-13 — Medium — still-open — genetics cosmetic to profit

**Current evidence.** Cull/auction/settlement prices still derive from weight × condition × catalog price; no genetics NAV bucket exists in `src/farmbench/engine/scoring.ts`. Benchmark profitability is only partially resolved: `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable and no genetics-specific band exists. **Exact fix.** Add a catalog-backed EPD premium and inbreeding discount to sale settlement and write selected EPDs into offspring/NAV. Source-verified, runtime NAV probe not re-probed.

## F-A..F-H — FIXED — preserved prior reproduction fixes

Selection tools live (`registry-livestock-depth.ts:174-196,573-631`); `advanceGestation` via Night (`livestock-breeding.ts:246`, `livestock-tick.ts:338`); `breed` uses `BREEDING_WINDOWS` (`registry-livestock-husbandry.ts:227-231`); `parturition` consumed/surfaced; colostrum reserve passed; `advanceReproductionNight` Night-wired with pending-AI alerts; `GENETICS_LEDGER_CAP = 400` matches the invariant bound; age increments once at Night (`livestock-tick.ts:399-401`).

## v3 findings now closed by applied fixes

- **BG-01 (NEW CRITICAL)** — `purchaseBirthDate` clamp (`livestock-cohorts.ts:843-851`; probe).
- **BG-02 (NEW CRITICAL)** — `daysSinceBirth: ageDays` on buy + 450-day adult floor (`registry-livestock-sales.ts:1090-1093,1174`; probe).
- **BG-08** — full sale-gate chain on `cull_livestock` (`animal-care.ts:637-671,883-905`).
- **BG-09 (headline)** — `HEAT_DETECTION.synchronized = 1.05` (`livestock-ration.ts:391-393`).

Not closed: BG-03, BG-04, BG-05, BG-06, BG-07, BG-09 (sireId residual), BG-10, BG-11, BG-12, BG-13.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** mating schemas still lack `sires`/`dams`/`epds`/`ancestors`/`maxPairs`; pedigree helpers have no tool callers; `calveAnimals` still passes fixed 0.5/0.3 and writes `inbreedingCoefficient:0` (`livestock-cohorts.ts:1174-1206`); standard detail still skips `calveAnimals`; `transferEmbryo` remains donor-blind; no genetics block in observation; `breedable()` still excludes `feedlot`; replacement helpers remain dead; `scoring.ts` has no genetics bucket. The landed lien guards cover sale paths but not genetics pricing. New caveat: benchmark profitability is only PARTIAL — seed 1 unprofitable, seeds 2–3 profitable, no genetics-specific band.

## Recommended fix order

1. BG-04/05/06 (pedigree and EPD propagation) — the core "genetic gain" premise.
2. BG-07 (donor accounting), BG-03/BG-10 (schemas and observation) — reachability and decision support.
3. BG-11/12/13 (smaller seams + economics); preserve BG-01/02/08/09 with regressions.

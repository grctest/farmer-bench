# Findings and fixes — Conception-to-Weaning Farmer (v3, seed 1)

Severity-ranked findings from the current source and seed-1 dispatcher probes. There is no v1/v2 folder for this prompt, so every finding below is `NEW` unless marked `still-open` (a known cross-persona residual) or `FIXED` (verified closed by the post-v2 remediation passes). All line numbers were re-verified against current source.

## Critical

### CW-01 — Colostrum fed/missed has zero survival effect (NEW)

`giveColostrum` writes `calvesFed`/`calvesMissed` (`src/farmbench/engine/livestock-nutrition.ts:372-373`) and the state/invariant types (`src/farmbench/engine/state/herd-care-state.ts:60-61`, `src/farmbench/engine/state/invariants-livestock.ts:88-93`), but no reader exists in `dailyMortality`, `mortalityCheck`, the weaning path or scoring. A fed and a missed calf end identically. The persona's entire edge is cosmetic.

**Fix:** Add `colostrumFed`/`colostrumMissed` inputs to `[[src/farmbench/engine/livestock-reserves.ts#dailyMortality]]` with a missed-calf neonatal penalty inside the 1-day window; pass `herd.colostrum` from the Night tick at `src/farmbench/engine/livestock-tick.ts:975-1021`. Add a unit test comparing fed-vs-missed head counts after the window.

### CW-02 — No weaning stage or weaned-head economy (NEW)

A repo-wide `wean` search finds only EPD trait names and `weanWeightKg` growth constants (`src/farmbench/engine/livestock-growth.ts:43-115`). There is no wean tool, no weaned state, no weaning-weight gate and no weaned-head product. Sale paths (`cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`) sell generic head at cull/meat value.

**Fix:** Add `wean_calves` to `[[src/farmbench/tools/livestock/registry-livestock.ts]]`, a weaned-cohort state seam, a `weaned-calf`/`weaned-lamb` catalog product, and a sale branch in `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]]` paying a weaned-head premium over `cullValueCents` (`src/farmbench/engine/livestock-breeding.ts:78`). Gate on `weightAtAgeKg`.

### CW-03 — No profitability floor (still-open, external data / product decision)

Seed-1 365-day NAV: 26,586,000 → 21,178,013 cents (−$54,080). Consistent with the cross-persona residual in `lat.md/agent-readiness` (fixed-cost/yield calibration, every reference seed in the red). Not fixable with arbitrary constants.

**Fix:** Product decision to recalibrate fixed costs and livestock baselines so a reference driver is profitable on seed 1; then re-run `bun run reference:year`. See `[[agent-readiness-v2/README.md]]` for the standing rationale.

## High

### CW-04 — Conception drivers mis-specified (NEW)

`[[src/farmbench/engine/livestock-ration.ts#conceptionProbability]]` (`:411-441`) takes only semen SKU, heat-detection label, tank level and optional `tMaxC`. Ration and condition are absent; `tMaxC` is never passed by either live caller (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:374-378`, `src/farmbench/engine/advanced-reproduction.ts:204-207`). Natural service always settles (`registry-livestock-husbandry.ts:330-334`).

**Fix:** Add `rationQuality`/`conditionScore` inputs and multiply them into the probability; pass `tMaxC` at both call sites; give natural service a seeded roll; derive `heatDetection` from an observable oestrus event (see `stage-2-conception.md`).

### CW-05 — Dystocia unreachable for a bought-bred herd (NEW)

`[[src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving]]` returns calm when `herd.breedingInputs?.sireBirthWeightKg` is undefined (`:387-388`), which is the case for every bought-bred herd; supplying it at `breed` is mate selection (out of scope). No dystocia alert in `buildObservation`.

**Fix:** Default the sire weight from species/catalog at purchase (or expose it on `buy_livestock`), and add a `DYSTOCIA_RISK` alert in `[[src/farmbench/engine/observe.ts#buildObservation]]` naming `assist_birth`.

### CW-06 — No gestation loss risk (NEW)

`[[src/farmbench/engine/livestock-breeding.ts#advanceGestation]]` (`:57-75`) deterministically advances to calving; no abortion/returns/embryonic loss. Condition is not consulted (`advanceHerdGestation` uses a health-derived placeholder at `:246-255`).

**Fix:** Add a seeded loss draw on a new `breeding.loss` stream driven by condition/heat/disease; clear the scheduled `parturition` item on loss and emit a `PREGNANCY_LOST` notice.

### CW-07 — 1-day colostrum window closes silently (NEW)

`COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts:21`); no post-birth alert in observation. Probe: day-2 call rejected with `no birth inside the colostrum window`.

**Fix:** Add a `colostrum:window_open` alert in `[[src/farmbench/engine/observe.ts#buildObservation]]` naming `give_colostrum`, fired on `lastBirthDay`/`ageDays === 0`.

### CW-08 — `assist_birth` banks zero colostrum reserve (NEW)

`assistBirthLivestock` calls `recordHerdBirth(herd, state.clock)` with no reserve argument (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:708-723`), unlike the Night tick (`:994-998`).

**Fix:** Pass `COLOSTRUM_LITRES_PER_CALF` when `!calfLost`: `recordHerdBirth({...}, state.clock, calfLost ? 0 : COLOSTRUM_LITRES_PER_CALF)`.

## Medium

### CW-09 — Bought-bred herds have no `parturition` scheduled item (NEW)

Only `breed` creates the item (`registry-livestock-husbandry.ts:458-467`); a `buy_livestock { daysBred }` herd has none, so the scheduled-calving deadline path in `buildObservation` cannot fire for it.

**Fix:** On `buy_livestock`, when `daysBred` is present, append a `parturition` item with `dueDay = day + (gestationDays - daysBred)`.

### CW-10 — Colostrum is free (NEW)

`giveColostrum` posts no ledger entry despite the prompt's "its cost".

**Fix:** Post a small veterinary/labour debit in `[[src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup]]`, deriving cash from the ledger.

### CW-11 — Deficiency flags are caller-invented (NEW)

`set_mineral_deficiencies` accepts caller labels; no feed-truth derivation and no observation alert.

**Fix:** Derive flags from ration analysis in `[[src/farmbench/engine/livestock-nutrition.ts]]`; publish a `mineral_deficiency` alert.

### CW-12 — `process_livestock` silent product-alias canonicalization (NEW)

Probe: `process_livestock { productId:'beef-calf', head:2 }` minted a `cull-cow` lot of `quantity:1`; `sell_product { product:'beef-calf' }` then returned `INSUFFICIENT_INVENTORY`.

**Fix:** Return a `PRODUCT_REDIRECT` code with the canonical product id, or mint the requested lot; make lot `quantity` equal `headCount`.

### CW-13 — `send_to_processing` arg-name gap (NEW)

The handler reads `headCount` (`src/farmbench/tools/registry/markets.ts:1372`); passing `head:2` (also in the schema) yields `VALIDATION_ERROR {headCount:0}`.

**Fix:** Add `head` → `headCount` to `[[src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES]]` and narrow the schema description.

## Low

### CW-14 — `mortalityCheck` is a superseded stub (NEW)

`src/farmbench/engine/livestock.ts:141` has no live callers; `src/farmbench/engine/livestock-tick.ts:2-5` documents that `dailyMortality` is the live path. The prompt names the stub.

**Fix:** Either wire it as a thin wrapper over `dailyMortality` or mark it deprecated in the symbol docs and point auditors at `[[src/farmbench/engine/livestock-reserves.ts#dailyMortality]]`.

## Verified FIXED (post-v2, current code)

- **FX-01** In-year births: `[[src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation]]` called from `livestock-tick.ts:338`; probe confirmed calving.
- **FX-02** Colostrum reserve at birth: `livestock-tick.ts:994-998` passes `birthGain × COLOSTRUM_LITRES_PER_CALF`; probe returned 2 L.
- **FX-03** `give_colostrum` public, window-gated, real mutation: `registry-livestock-followups.ts:713-767`; probe confirmed in-window feed and out-of-window rejection.
- **FX-04** Calving alerts in observation: `src/farmbench/engine/observe.ts:1818-1853`.
- **FX-05** Copper toxicity commits deaths/health/vet/withdrawal: `src/farmbench/engine/livestock-nutrition.ts:420-491` via `registry-livestock-followups.ts:541`.
- **FX-06** Cull/process/sale post cash: probe paid 216,970 cents for 2 head; `cullValueCents` path live.

## v1/v2 finding status

Not applicable — this is a new prompt (90) with no `agent-readiness/` or `agent-readiness-v2/` folder for this scenario. The related v3 audits were used only to orient the code reading; every finding above was re-derived from current source and independent seed-1 probes.

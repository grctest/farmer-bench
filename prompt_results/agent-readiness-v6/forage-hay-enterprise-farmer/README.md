# Agent-readiness v6 audit — the forage-and-hay enterprise farmer

**Scenario:** `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`
**Audited:** 2026-12-18, source-only (no tests, no dispatcher probe, no live provider, no source/config/doc modification).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (checked-in catalog/reference artifacts read as documentation, not proof of today's runtime), `historical` (a prior audit's claim preserved but not used to establish current status). **No `runtime-probed` claim is made anywhere in this report.** Per operator instruction, the optional fixed-seed public-dispatcher probe was skipped; runtime behavior was **not re-probed**, and all conclusions rest on static file/symbol evidence and source-derived arithmetic.

## Overall verdict: Partially functional

The hay loop exists in the current engine: a single `manage_forage` entry and a single `sell_forage` entry are registered, `advanceForageNight` has a live Night caller on both hired-crew and owner-only farms, work-order completion mints a provenance lot plus an ordinary `hay` inventory lot, and the sale path derives price from the catalog, RFV and certification without trusting caller prices. But two of the Public Tool Surface's own gates fail for the two central tools, so a provider-driven agent cannot reliably drive the loop through the advertised schema:

- **Critical — the provider-visible schemas of both central tools omit their functional arguments.** `mutationToolArgKeys` (`registry.ts:391-413`) narrows generated mutation schemas to words that appear in the tool description. The `manage_forage` description never says "operation", "field", "crop", "storage" or "note", and the `sell_forage` description never says "product" or "quantity", so `exportToolSchemas()` emits `additionalProperties:false` schemas that do **not** expose `operation`, `fieldId`, `cropId`, `storageId`, `lotId`, `note`, `budget`, `product`, `quantityKg` or `lotId`. A model that follows the schema cannot issue a valid mow/rake/bale or sale call. (Dispatch validation is broader, so a model that guesses the argument names may still get through — that runtime question was not re-probed.)
- **High (root cause) — generated mutation schemas are derived from description words**, simultaneously dropping documented handler keys and admitting unrelated shared keys; the same defect explains both schema findings and is catalog-wide, not forage-specific.
- **Medium — Night spoilage consumes inventory without posting the matching `losses`/`inventory` ledger entry** (`forage.ts:820-822`), while the combustion branch one block below does post it (`forage.ts:852-874`). Confirmed open (F23-A).
- **Medium — the baling path can never mint silage.** `baleForage` chooses `silage` only when `windrow.cropId === 'corn_silage'` (`forage.ts:1140-1141`), but `FORAGE_CROPS` has only `alfalfa` and `cover_mix` (`forage.ts:73-96`), and `isForageCropId` rejects every other id. `sell_forage` advertises `silage`; the only reachable silage lots come from the separate `manage_pasture action=cut` path (`field-work.ts:1605-1658`).
- The RFV result does have a live, self-contained delayed path (`testForageLot` stamps `clock ordinal + 3`; `advanceForageNight` resolves it on the shared constant `FORAGE_TEST_TURNAROUND_DAYS = 3`) and does not depend on a mail-routing path.

## Results, separated

### Technical support: Partially functional

| Stage | Verdict |
|---|---|
| 1. Orientation | Partially functional |
| 2. Establishment | Partially functional |
| 3. Cutting and curing | Partially functional |
| 4. Baling and storage | Partially functional |
| 5. Budget, labs and use | Partially functional |
| 6. Sale | Partially functional |
| 7. Profit and repeatability | Not verifiable (source-only); per-cycle arithmetic positive, full-season persona profitability unestablished |

Every stage is reduced below "fully functional" by the exposed-schema defect on the public tool that drives it; the engine mechanics behind stages 2–6 are otherwise source-verified as real mutations with live callers.

### Economic result: Not verifiable (source-only)

No fixed-seed 365-day run was dispatched, so persona profitability is **not established**. Source-derived arithmetic (see `stage-7-profit.md`): a 40-acre alfalfa field at `6,000 kg/ha`, `0.85` field factor and ~`0.92` settled quality yields roughly 76 t of baled hay; at the catalog 18 c/kg and an early-cut factor near 1.08 that is roughly 1.4–1.5 M cents of gross before mow/rake/bale work orders, seed and any storage cost. That is a plausible positive per-cycle gross margin, but it is not a 365-day net and does not prove this persona's profitability (the committed reference baseline is a different persona/seed and is `committed-artifact` only).

## Persona configuration recorded for this audit

- seed `'1'` (repository fallback seed; `FARMBENCH_SEED_MODE` defaults to `fixed`);
- ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig:202-233` always resolves it);
- opening scenario `standard` (canonical opening: one 40-acre leased field `F-001`, cash 10,000,000 cents, operating line 5,000,000 cents) — `committed-artifact`;
- horizon 365 days / 1,460 ticks, one crop year;
- difficulty `standard`, observability `full`, perturbation `baseline`, stance `pragmatist`.

The seed was **not** dispatched. Every claim below is `source-verified` or `committed-artifact`, and the arithmetic claims are labelled `source-verified`.

## Resolved since prior audit

- **F23-01 — FIXED.** `sell_forage` now prefers the lot's persisted `storageQuality.cropId` and echoes a conflicting caller `cropId`/`crop` as ignored (`markets.ts:841-853`, `markets.ts:896-903`). Verified `source-verified` in this audit; see `findings-and-fixes.md`.
- **F23-A — STILL OPEN.** Night spoilage in `advanceForageNight` consumes inventory without posting the matching ledger loss (`forage.ts:820-822`); see `findings-and-fixes.md` finding F23-A.

## Files in this folder

| File | Contents |
|---|---|
| `stage-1-orientation.md` | Discovery/read tools, eligible crop/storage bands, windrows/lots, cure advice, alerts, capacity prerequisites |
| `stage-2-establishment.md` | Eligible forage crop, seed units, field-work activation, stand establishment, `FORAGE_CROPS` set |
| `stage-3-cutting-curing.md` | Mow/rake work orders, seeded weather, `advanceForageNight`, rain/moisture/quality, blocked/recovery notices |
| `stage-4-baling-storage.md` | Bale work order, maturity/salvage gates, storage cost/capacity, provenance + ordinary lot, unique ids, spoilage sync |
| `stage-5-budget-labs-use.md` | Budget, delayed lab result, `forageCoverDays`, home-herd feed consumption |
| `stage-6-sale.md` | `sell_forage` lot selection, kg units, catalog price, RFV adjustment, caller-price rejection, lien gate, settlement |
| `stage-7-profit.md` | Per-cycle reconciliation, rain damage, blocked baling, depleted lots, year boundary, technical vs economic verdicts |
| `findings-and-fixes.md` | All findings ranked, exact fixes and positive/negative regression scenarios |
| `verification.md` | How to re-check every claim in this report without running tests |

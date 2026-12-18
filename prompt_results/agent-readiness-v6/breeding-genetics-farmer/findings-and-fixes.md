# Findings and fixes — breeding and genetics farmer

All findings below are **source-verified** unless labelled otherwise. No runtime probe was authorized, so no claim of runtime success is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/document/helper drift.

## Ranked findings

### BG-C1 — Critical — `manage_livestock` provider schema omits `herd_id`/`herdId`, `method`, `sireId`, `semenSku`

**What:** The exported schema for `manage_livestock` (commit artifact `docs/reference/tools/livestock.json`, 136 properties) contains neither `herd_id`/`herdId` nor `method`, `sireId`, `semenSku`. Since `manageLivestock` resolves the herd with `stringArg(input,'herdId')` only and returns `UNKNOWN_ID` for all non-inspect actions without it (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` 258–260, 321), a schema-driven agent cannot target **any** livestock mutation — including `breed`, `genetics`/`mating_plan`, `sell`, `auction`, `parturition`. `breedLivestock` also defaults `method` to `'natural'` when absent (`registry-livestock-husbandry.ts#breedLivestock` 378), so AI breeding and sire selection are unreachable through the public surface. `providers/prompt.ts#providerToolsForSession` (1070–1087) feeds `exportToolSchemas()` to the model; `registry.ts#mutationToolArgKeys` (392–412) narrows keys to words appearing in the description, which omits these names. Dispatch validation still accepts them via the broad domain schema (`validationSchemaFor`), so scripted/manual callers work — this is specifically a provider-surface blocker.

**Impact:** Core-loop blocker for the persona. Mate selection, AI breeding and targeted parturition/culling cannot be expressed by the model.

**Exact fix:**
1. In `src/farmbench/tools/input-schema-fallbacks.ts#V6_MANAGE_LIVESTOCK_ACTION_KEYS` (line 1161), add `'herdId','herd_id','method','sireId','sire_id','semenSku','heatDetection','nitrogenTankLevelPct','technicianId'` (and any handler-read aliases named in the description). This makes `fallbackArgKeysFor('manage_livestock')` include them; because `mutationToolArgKeys` still narrows by description words, ALSO extend the `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (line 97) to explicitly name `breed (method: natural|ai, sireId, semenSku, heatDetection, nitrogenTankLevelPct)` and `herdId` (or add `manage_livestock` to the keys exempted from `mutationToolArgKeys` narrowing in `registry.ts#fallbackInputSchema`/`#mutationToolArgKeys`).
2. Regenerate `docs/reference/tools/livestock.json` via the sanctioned tool-manifest script so the committed provider schema reflects the fix.

**Positive regression:** A schema-driven call `manage_livestock{action:'breed', herdId:'H-002', method:'ai', sireId:'<catalog-sire>'}` on an open, ready dairy/beef herd posts the AI fee, returns `code:'OK'` and leaves `breeding.status:'bred'` with `breedingInputs.sireId` set; `get_genetics{herdId:'H-002'}` then lists that sire as a candidate.

**Negative regression:** `manage_livestock{action:'breed', method:'ai'}` with no `herdId` still returns `UNKNOWN_ID`; `method:'laser'` still returns `VALIDATION_ERROR` with `allowed:['natural','ai']`.

---

### BG-H1 (F-BG-09) — High — embryo-donor stamp is set but never cleared

**What:** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` sets `embryoDonorGenetics: stamp` on a successful recipient (line 444). The only reader is `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (line 1433), which applies the donor EPDs, `damId = donor.herdId` and `inbreedingCoefficient = donor.inbreedingPct` to **every** offspring record it writes. No caller clears the seam; grep shows only one write and one read. Consequently every later natural/AI calf from that herd inherits the donor's genetics and false parentage — a state-corruption / materially misleading result. This is the matching audit's still-open High finding.

**Exact fix:** In `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock` (after `writeHerdCalvingGenetics`, lines 1536–1538), strip the seam from the committed herd on the first calving after a transfer (and in `livestock-breeding.ts#advanceHerdGestation`'s Night-calving patch, remove `embryoDonorGenetics` when the litter is produced). Specifically, have `writeHerdCalvingGenetics` return a `donorConsumed: boolean` and build the patched herd with `embryoDonorGenetics: undefined` for that calving; ensure the transferred embryo's own litter (not subsequent litters) carries the donor stamp by keying the stamp to the transfer's `forecastOnly` parturition id or a `donorTransferId`.

**Positive regression:** After one successful transfer on herd R, R's first calving produces an offspring record with donor EPDs/`damId`; a subsequent breed (fresh sire) + calving on R produces offspring with the new sire's EPDs and the herd's own dam id, and no donor stamp remains in state.

**Negative regression:** A transfer that fails (`succeeded:false`) never sets `embryoDonorGenetics`; a herd without a transfer never produces donor-stamped calves.

---

### BG-H2 — High — growth EPDs never reach live per-head weight (advertised genetic gain dead)

**What:** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth` applies `epdGrowthMultiplier` only when `opts.epds` is supplied (688–692, 705). Its only live caller, `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` (401–406), passes `{feedShare, speciesId}` and never `epds`, so the multiplier is always 1. Meanwhile `sireEpdHerdProjection` (`livestock-cohorts.ts#sireEpdHerdProjection` 1278–1313) is persisted only as an observation field `sireGrowthProjection` (`livestock-tick.ts#1792–1800`), not as a change to `herd.valueCents` or `avgWeightKg`. Offspring genetics rows store only `epds:{birth_weight}` (`calveAnimals` 1413), so even forwarding EPDs would yield a neutral multiplier for weaning/yearling. Dairy EPD yield *is* live (`livestock-tick.ts#dairyPeakYieldKgForHerd` 1600) and auction book value uses `geneticsBookValueAdjustment`, but the growth trait — the persona's core gain — does not settle.

**Exact fix:** Persist full mid-parent EPDs on offspring genetics rows in `livestock-cohorts.ts#calveAnimals` (replace `epds:{birth_weight:epd}` with the full `ExpectedProgenyDifferences` from `parentGenetics`/`expressEpd` per trait). In `livestock-detail-tick.ts#advanceHerdDetail`, pass `epds` resolved from the herd's active offspring/ledger EPDs into `advanceAnimalsGrowth`. If the intent is advisory-only, remove the growth-EPD claims from `lat.md/livestock-systems.md#Genetics and breeding` instead; do not leave a live-looking helper with no caller.

**Positive regression:** Two otherwise identical detail herds, one with a high weaning/yearling-EPD sire banked, diverge in `animal.weightKg` and realized cull/auction value after N ticks, bounded to ±10% (`EPD_WEIGHT_EFFECT_CAP_SHARE`).

**Negative regression:** A herd with no sire EPDs keeps bit-identical weights; a forged caller EPD cannot move weight beyond the ±10% band.

---

### BG-H3 — High — caller candidate arrays are parsed then discarded; mate selection dead on a fresh farm

**What:** `registry-livestock-depth.ts#parseBreedingCandidates` (1029–1068) builds sire/dam candidates from caller input, resolving EPDs from the catalog. But `livestock-genetics.ts#ledgerBreedingCandidates` (551–607) places these in `hypotheticalSires/hypotheticalDams`, while `matingRecommendations` (depth 995–1021) passes only the ledger-derived `sires`/`dams` to `selectMatings`. Thus the advertised capability to rank arbitrary candidate sires by index is dead. On the reference opening (layer-only, no seeded genetics — `engine/scenario.ts#LIVESTOCK`), buying livestock creates only `replacement` (dam) records (`registry-livestock-sales.ts#buyLivestock` 2318), and sire records are only created by a `breed` with a catalog `sireId` (which BG-C1 makes inexpressible). Result: `manage_livestock action=genetics|mating_plan` returns `VALIDATION_ERROR` 'genetics requires sire and dam candidates' with no enabling tool.

**Exact fix:** In `registry-livestock-depth.ts#matingRecommendations`, add a second advisory `selectMatings` call over `candidates.hypotheticalSires/hypotheticalDams` and return it as `whatIfRecommendations` (labelled advisory, `basis:'catalog-reference'`), keeping the ledger-sourced `recommendations` authoritative (preserves BG-15). Additionally, allow `get_genetics`/`mating_plan` to treat catalog reference animals of the herd's species as available sires when no sire record is banked, clearly labelled as catalog reference rather than owned genetics. Export `sires`, `dams`, `maxPairs` keys on both tools (they are currently absent from the committed schemas).

**Positive regression:** On a farm with no banked sire, `manage_livestock{action:'mating_plan', herdId:H, sires:[{id:'<catalog-sire>'}], dams:[...]}` returns ranked `whatIfRecommendations` with an accepted pair and inbreeding check; `get_genetics` exposes the same list.

**Negative regression:** A forged `epds` argument on a candidate cannot change any recommendation (EPDs still resolved from catalog); ledger-derived recommendations remain authoritative when both sets exist.

---

### BG-H4 — High — calving mints head without book value; purchased-herd calf crop does not settle in NAV

**What:** `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (326–337) returns `head: herd.head + litter` but no `valueCents`; `registry-livestock-husbandry.ts#parturitionLivestock` (1540–1553) likewise sets `head + litter` without value (`recordHerdBirth` only touches colostrum, `livestock-nutrition.ts#recordHerdBirth` 441–462). NAV's herd authority `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (321–362) rescales the opening baseline by head/health/condition, but falls back to raw `herd.valueCents` when no opening herd with that id exists (line 326, 334). Because the only breedable herd must be bought (opening is layer-only), its calves add head but zero NAV — so genetic gain via calf crop does not settle for the persona's core herd.

**Exact fix:** Add a state-derived newborn book value at calving: in both `advanceHerdGestation` and `parturitionLivestock`, compute `calfValueCents = litter * (catalog birth-weight × species cull price × condition factor, or `DEFAULT_CULL_WEIGHT_KG` fallback)` via a shared helper, include `valueCents: herd.valueCents + calfValueCents` in the patch, and post a balanced `inventory`/`livestock` value-conservation entry (per `lat.md/scoring.md#Settlement trust boundaries`). Alternatively, have `livestockNavValueCents` resolve an opening baseline by species for herds absent from the opening snapshot instead of returning raw value.

**Positive regression:** Buying a bred dairy cow, calving once, then calling `get_nav_breakdown` shows the herd's NAV bucket increase by one calf's state-derived value with a balanced ledger posting; selling that calf later does not double-count.

**Negative regression:** A lost pregnancy (`gestationLossProbability` draw) mints no head and no value; a zero-price species fallback cannot mint NAV.

---

### BG-M1 — Medium — sync-protocol cap counts completed records and never prunes

**What:** `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` checks `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols` (8, `state/foundation-seams.ts:12`) at line 179 and refuses a second *unfinished* protocol at 182, but `advanceReproductionNight` never removes completed protocols. After 8 protocols (including failed/completed ones) a herd can never schedule a 9th, even though all are terminal.

**Exact fix:** In `scheduleSyncProtocol`, count only unfinished protocols against the cap (`protocols.filter(p => !p.completed).length >= 1` already guards concurrent; cap the retained history at 8 by pruning oldest completed records before append). In `advanceReproductionNight`/`writeHerdCalvingGenetics`, prune terminal protocol records beyond the cap after marking them completed, preserving ids needed by pending AI alerts. Keep `state/invariants-extra.ts#assertAdvancedReproduction` cap consistent.

**Positive regression:** After 8 completed protocols on a herd, a 9th `schedule_sync_protocol` succeeds and the oldest completed record is pruned; pending-AI alerts still resolve.

**Negative regression:** A second unfinished protocol is still refused with `PRECONDITION_FAILED`; a herd at cap with an unfinished protocol cannot be pruned into an inconsistent state.

---

### BG-M2 — Medium — `appendGeneticsRecord` has no duplicate-ID guard

**What:** `src/farmbench/engine/livestock-cohorts.ts#appendGeneticsRecord` (994–1013) pushes unconditionally; no `records.some(r => r.id === record.id)` check. Derived ids can repeat (e.g., `${herd.id}-NB${day}-${damIndex}` for two parturition calls on the same day, or repeated buy ids if the high-water sequence is reset), skewing `geneticsBookValueAdjustment` averages and consuming the 400-row cap.

**Exact fix:** At the start of `appendGeneticsRecord`, if `state?.records` already contains `record.id`, return the existing state unchanged (idempotent upsert) or replace that row by id; add an `id` uniqueness check to the state invariant hub (`state/invariants-extra.ts`) mirroring `nextGeneticsRecordSequence`.

**Positive regression:** Calling `parturition` twice with identical args on the same day yields exactly one offspring genetics row; the ledger total increments by the true number of births.

**Negative regression:** Distinct births on the same day (different `damIndex`/litter index) still append distinct rows.

---

### BG-M3 — Medium — embryo-transfer records are unbounded

**What:** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` appends to `transfers` with no cap (395–449); `state/invariants-extra.ts#assertAdvancedReproduction` checks only field validity, not length. A long season of transfers can grow unbounded transfer history on a herd.

**Exact fix:** Add `maxEmbryoTransfersPerHerd` to `FOUNDATION_BOUNDS` and prune oldest transfer records (preserving the newest donor stamp linkage) with a `RECORD_CAP_EXCEEDED` refusal matching the sync path; enforce the same cap in the invariant.

**Positive regression:** A herd can complete a bounded number of transfers and continues to schedule more after old records prune; donor-stamp consumption (BG-H1) still works.

**Negative regression:** A caller cannot mint unbounded transfer records or evade the cap by varying ids.

---

### BG-L1 — Low — `selectMatings` inbreeding precedence prefers per-animal coefficient over pairwise pedigree

**What:** `src/farmbench/engine/livestock-genetics.ts#selectMatings` uses `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair?.(...) ?? inbreedingCoefficient(...)` (318–322). A candidate's own recorded coefficient therefore overrides the pairwise `pedigreeInbreedingPct` supplied by the tool (depth 995–1021). Ledger candidates never set `inbreedingPct`, so the tool path is safe today; the engine API can still be fed a misleading value.

**Exact fix:** Compute pairwise inbreeding first (`inbreedingForPair?.(...) ?? inbreedingCoefficient(...)`), and treat `candidate.inbreedingPct` as additional context only (e.g., `Math.max(pairwise, sire.inbreedingPct ?? 0, dam.inbreedingPct ?? 0)`), never as a replacement. Document ceiling semantics accordingly.

**Positive regression:** A pair with two shared ancestors is rejected at the 6.25 ceiling regardless of a supplied `inbreedingPct:0`.

**Negative regression:** A pair with no shared ancestors stays accepted.

---

### BG-L2 — Low — genetics premium/discount is auction-only and species-wide

**What:** `geneticsBookValueAdjustment` (`livestock-genetics.ts#geneticsBookValueAdjustment` 722–772) is consumed only by `registry-livestock-depth.ts#auctionBookValueCentsPerHead` (167) and the auction branch (337). Flat cull quotes (`defaultCullPriceCentsPerHead`) and processor payouts do not apply it, and the adjustment averages all active records of a species, so improving one herd lifts every herd of that species.

**Exact fix:** Either thread the adjustment into `liveSaleListedPriceCentsPerHead`/`cullQuoteForHerd` with a per-herd record filter, or explicitly label it as an auction-only, species-wide proxy in `lat.md/livestock-systems.md#Genetics and breeding` and in the tool response so the agent is not misled.

**Positive regression:** A high-merit herd realizes a higher auction bid than a low-merit herd; **negative:** an unrelated low-merit herd of the same species does not inherit the premium if per-herd filtering is chosen.

---

### BG-L3 — Low — `get_advanced_reproduction_status` has no paging/detail filter in its exported schema

**What:** The read-only status tool returns all herds' `advancedReproduction` seams and has no `herd_id` in its committed schema (commit artifact `docs/reference/tools/livestock-7.json`, 8 properties). Payload grows with herd count (not with protocol count, which is capped at 8).

**Exact fix:** Add `herd_id` and `cursor`/`limit` handling in `advancedReproductionToolEntries`' status invoke and declare the keys in its schema/description.

**Positive regression:** Filtering by `herd_id` returns only that herd's protocols/transfers.

**Negative regression:** Omitting filters keeps the current all-herds summary behavior.

---

## Resolved since prior audit

These were listed in the prompt's "Current implementation notes (post-remediation)" as resolved; I re-derived them from current source:

- **BG-17 — correct public sale surface: RESOLVED (source-verified).** Every live-animal/product outlet funnels through `livestock-sale-gate.ts#livestockSaleGate`; the cull path forwards `DEADSTOCK_NOT_SALEABLE` (`tool-plumbing.md#Livestock tools`, `registry-livestock.ts#DEADSTOCK_REJECTION_CODE`). BG-17 is a historical lead only.
- **BG-15 — `ledgerBreedingCandidates` is the ledger-sourced candidate authority: RESOLVED (source-verified), with a residual consequence.** `livestock-genetics.ts#ledgerBreedingCandidates` returns `source:'ledger'` and quarantines caller candidates into `hypothetical*`; forged caller EPDs cannot move a recommendation. The residual consequence (those hypothetical candidates are never surfaced) is tracked as BG-H3, not a re-opening of BG-15.
- **BG-16 — `advancedReproductionAlerts` sets `enablingTool: 'get_advanced_reproduction_status'`: RESOLVED (source-verified).** `advanced-reproduction.ts#advancedReproductionAlerts` line 523.
- **F-BG-09 — embryo donor stamp never cleared: STILL OPEN (source-verified), tracked as BG-H1.** Only one write (`advanced-reproduction.ts:444`) and one read (`livestock-cohorts.ts:1433`); no clearing caller exists. This is the matching-audit finding re-verified against today's source.

# Findings and fixes - sheep

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source resolves `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source default `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence classes: **source-verified** in current `src/farmbench/**`;
**committed-artifact** for `lat.md/**`, `README.md`, `CHANGELOG.md` and catalog JSON;
**runtime-probed: none** (no probe authorized); **historical** for prior
`prompt_results/**` audits.

Severity scale: Critical (consequence unreachable or free money), High (a required
consequence missing at a scored/sale boundary, or a repeatable NAV mint), Medium
(degraded but present consequence, or a cost/settlement inconsistency), Low
(observability/naming defect).

## Resolved since prior audit

Prior sheep audit (`prompt_results/consequences/animals/06-sheep/`, **historical**)
reported SH-01..SH-04 plus two resolved items. Current status:

- **Wool clip single authority and grading: resolved.** `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`
  is the one clip writer, guarded by `woolLastShearYearIndex` and the
  `WOOL-<year>-<herdId>` lot-id check, and `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
  delegates to `#fleeceConditionGrade` (`min(health, fleece)`). Two new defects are
  recorded below: the guard is year-equality, not elapsed growth (F1), and the clip is
  not posted to the ledger (F2).
- **Copper toxicity chain: resolved.** Dose stamps, the 100-head attribution cap with
  disclosure, the 28-day treatment/individual withdrawal, the live sale block and the
  product-sale block are live: `sellLivestockProduct` runs
  `livestockProductGateBlock` -> `livestockSaleGate` on the lot's lineage herds before
  pricing, and that gate scans individual withdrawal stamps. A residual probe-level gap
  is recorded as F3 (Medium).
- **SH-01 lameness never reaches the cull class: still open** (F6). All `cullClassForHerd`
  callers still omit `opts.lamenessScore`.
- **SH-02 manure handling wage for sheep: still open** (F7). The Night wage is still
  `herd.speciesId === 'swine'` only.
- **SH-03 disposal compounding one-shot per death movement: partially resolved.** The
  charge is now night-scoped and compounds again each night
  (`DISP-<herd>-<movement>@<clockOrdinal>`), but the documented
  `enableDisposalCompounding` gate is not read anywhere (F8).
- **SH-04 pen-cleaning overdue feedlot-only: resolved.**
  `src/farmbench/engine/care.ts#penCleaningDueDays` now has no species guard and
  `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` emits it for every herd.

## F1 (High) - A second full wool clip is minted across the year boundary

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip` (guard at
  `herd.woolLastShearYearIndex === clock.yearIndex` and the lot-id check) and
  `src/farmbench/engine/animal-enterprises.ts#shearWool` (same year-equality guard).
- **Caller chain**: `shear_wool` (`src/farmbench/tools/registry/crop-animal-expansion.ts`,
  order 148) -> `shearWool` -> `applyWoolClip`; and `husbandry_task task=shear`
  (`src/farmbench/tools/registry/animal-care.ts`) -> `applyWoolClip`.
- **Persisted before/after**: before: `woolLastShearYearIndex: 0`, inventory
  `WOOL-0-<id>` 640 lb (80 head). Shear on day 365 of year 0, then `end_day` to year 1
  day 1 and shear again: after: `woolLastShearYearIndex: 1`, inventory adds
  `WOOL-1-<id>` 640 lb at grade A (days since shear = 1). The clip uses
  `shearingYield(head)` = `WOOL_LB_PER_SHEEP_SHEARING` 8 lb/head regardless of elapsed
  growth.
- **Ledger/NAV effect**: each clip lot is valued at 640 lb x 113 c/lb x grade (72,320 c
  at grade A) and enters NAV at the 0.85 inventory haircut (61,472 c), with no ledger
  posting (F2). The second clip is pure repetition of the first fleece.
- **Evidence class**: source-verified.
- **Fix**: replace year-equality with an elapsed-growth guard in `applyWoolClip` (the
  single authority), e.g. refuse when `daysSinceShearFor(herd, clockOrdinal)` is below a
  published minimum interval (about 300 days) unless an explicit emergency-shear reason is
  recorded; scale `woolLb` by elapsed days up to a documented multi-year cap. Keep the
  year-scoped lot id for history.
- **Positive regression**: `shear_wool herdId=<id>` at day 200 year 0 -> `OK`, exactly
  one `WOOL-0-<id>` lot, `woolLastShearYearIndex === 0`; a repeat in the same year ->
  `ALREADY_SHEARED`, inventory and cash unchanged.
- **Negative regression**: shear at day 365 year 0, `end_day`, shear at day 1 year 1 ->
  **currently `OK` with a second full lot**; after the fix it must refuse (no second lot,
  no NAV change) or pay only the elapsed-day share.

## F2 (High) - The wool clip mints a valued lot with no ledger posting

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip` (creates the
  inventory lot, never touches `state.ledger`); `src/farmbench/engine/animal-enterprises.ts#shearWool`
  (no ledger); `src/farmbench/tools/registry/animal-care.ts` shear branch (pays the care
  cost but never debits inventory for the clip).
- **Caller chain**: `shear_wool`/`husbandry_task task=shear` -> `applyWoolClip`; later
  `sell_product product=wool` -> `livestockSaleBookValueEntries` credits `inventory` by
  the lot book value (`src/farmbench/engine/livestock-value.ts`).
- **Persisted before/after**: before: no wool lot, ledger inventory balance X. After the
  clip: wool lot 640 lb / 72,320 c, ledger unchanged at X. After the sale: ledger
  inventory X - 72,320 c while state inventory drops by the same lot.
- **Ledger/NAV effect**: NAV (state-summed in `src/farmbench/engine/scoring.ts#computeNav`)
  rises by the haircut lot value at clip; the double-entry books record nothing on the
  clip and are pushed negative on `inventory` at sale. Contrast the `collect` path,
  which posts `inventory` debit / `livestock_sales` credit
  (`src/farmbench/tools/livestock/registry-livestock.ts` lines 1792-1804).
- **Evidence class**: source-verified.
- **Fix**: post the clip inside the single authority, e.g. `applyWoolClip` (or its
  callers) posts `inventory` debit and `livestock_sales` credit for `valueCents` through
  `postLedgerEntry`, or reduces herd `valueCents` by the same amount if the fleece is
  considered part of herd value. The shearing cost stays a separate expense.
- **Positive regression**: take one clip -> the ledger `inventory` account delta equals
  the lot `valueCents`; sell the lot -> the inventory account returns exactly to its
  pre-clip balance; cash delta equals the sale proceeds.
- **Negative regression**: sell a clip without a prior clip posting -> currently the
  inventory account ends negative; after the fix no sale can credit more inventory than
  was debited (assert `accountBalanceCents(ledger,'inventory')` never falls below its
  pre-clip value).

## F3 (Medium) - The lot-level residue probe reads only group treatment records

- **Where**: `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` (reads only
  `herd.treatments`), `#matchingWithdrawalActive`, `#lotWithdrawalProbe`;
  `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (individual detail
  stamps `individuals[].withdrawalUntil*` + `diseaseId` with no group treatment record).
- **Caller chain**: `manage_livestock action=minerals` with `mineral-mix` ->
  `applyCopperPoisoning`; `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`)
  first runs `livestockProductGateBlock` -> `livestockSaleGate` on the lot's lineage herds
  (which **does** scan individuals through `saleGateForHerd`), then runs
  `residueTestAcrossLots` with `lotWithdrawalProbe` (which does **not**).
- **Persisted before/after**: before: ewe individual withdrawal active. Selling wool or
  lamb while the source herd is live and in withdrawal is **refused by the live gate** -
  this leg is correct. After the herd is retired/replaced or through an outlet that skips
  the live gate, the lot probe reports `withdrawalActive: false` and the residue draw is
  neutral. No mutation in the read-only probe.
- **Ledger/NAV effect**: none while the live gate runs; a bypass outlet can settle a
  residue-bearing lot at full price.
- **Evidence class**: source-verified.
- **Fix**: make `herdWithdrawalActive` also read active individual `withdrawalUntil*`
  stamps (or have `applyCopperPoisoning` always write a group-level treatment record in
  addition to per-head stamps), and pass that truth to every shared consumption outlet.
- **Positive regression**: clean ewe, clip and sell wool -> `OK`, lot priced at grade,
  inventory and cash move once.
- **Negative regression**: dose `mineral-mix` to a sheep herd under individual detail,
  then `sell_product product=wool qty=<clip>` -> currently `WITHDRAWAL_ACTIVE` from the
  live gate (assert this stays true); then retire the herd row and retry the lot sale ->
  currently `OK`; after the fix the lot probe must still refuse while the withdrawal is
  active.

## F4 (Medium) - Fleece contamination, storage and elapsed growth are not modelled

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade`
  (`moistureTaint` branch lines 1965-1970; never-shorn `days === null` -> `'B'` line
  1957-1959), `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` (only caller,
  always `false`), `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip` (no
  `storageQuality` on the lot), `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  (no wool storage pass), and the two yield authorities
  `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` (3.5 kg, dead) versus
  `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` (8 lb, live).
- **Caller chain**: `shear_wool`/`husbandry_task task=shear` -> `woolGradeForHerd` ->
  `fleeceConditionGrade`; `sell_product product=wool`.
- **Persisted before/after**: the grade is A/B/C from health and days since shear only;
  a wet or muddy clip writes the same grade; the lot has no storage fields, so holding it
  for any number of days changes nothing.
- **Ledger/NAV effect**: a dirty or degraded clip sells at the clean grade; no storage
  loss ever posts.
- **Evidence class**: source-verified.
- **Fix**: derive a contamination/moisture flag from persisted state (paddock mud/rain,
  pen bedding, shearing-day weather) and pass it into `fleeceConditionGrade`; stamp
  `storageQuality` on the wool lot and step the grade down in a Night pass for warm/wet
  storage; grade never-shorn as C rather than B; keep one yield authority (use
  `WOOL_KG_PER_HEAD * KG_PER_LB` in `shearingYield` or delete the dead constant and fix
  `lat.md/livestock-systems.md`).
- **Positive regression**: healthy flock shorn on time, clean dry storage -> grade A at
  clip and sale.
- **Negative regression**: (a) clip taken in mud/rain -> grade B or C, not A;
  (b) lot held warm/wet for the published window -> grade steps down and cannot be
  relabelled; (c) never-shorn flock at day 400 -> grade C (currently B).

## F5 (Medium) - The two shear paths disagree on cost, and a repeat shear pays with no wool

- **Where**: `src/farmbench/tools/registry/crop-animal-expansion.ts` `shear_wool`
  (no cost), `src/farmbench/engine/animal-enterprises.ts#shearWool` (no cost),
  `src/farmbench/engine/care.ts#CARE_TASK_SPECS.shear` (`costCents: 2_000`),
  `src/farmbench/tools/registry/animal-care.ts` shear branch (posts 2,000c, ignores
  `applyWoolClip` failure and still returns `OK`).
- **Caller chain**: as above.
- **Persisted before/after**: `husbandry_task task=shear`: cash -2,000c, care shear stamp,
  one lot. `shear_wool`: cash unchanged, care shear stamp, one lot. A second
  `husbandry_task task=shear` in the same year: cash -2,000c, new care stamp, no lot.
- **Ledger/NAV effect**: a free clip versus a paid one; the repeat posts an expense with
  no output.
- **Evidence class**: source-verified.
- **Fix**: route both tools through `shearWool` (one cost authority), or make
  `shear_wool` charge the same 2,000c; in the husbandry branch, if `clip.code !== 'OK'`,
  return that code and do not commit the care stamp.
- **Positive regression**: both paths -> cash delta -2,000c and one lot.
- **Negative regression**: second shear in the same year -> `ALREADY_SHEARED`, cash
  unchanged, no new care stamp.

## F6 (Medium) - The scored lameness authority never reaches the cull class

- **Where**: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`
  (`opts?.lamenessScore` branch lines 1682-1691) versus its callers
  `src/farmbench/tools/livestock/registry-livestock.ts` (2599),
  `src/farmbench/tools/registry/animal-care.ts` (1117, 1316),
  `src/farmbench/tools/registry/markets.ts` (1567),
  `src/farmbench/engine/livestock-processing.ts` (434) and
  `src/farmbench/engine/observe-views.ts` (1555), all called without opts. The score
  authority is `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`
  (live in `herdDiscipline`).
- **Persisted before/after**: no mutation. A ewe with score 2, health 90, condition 3,
  no disease quotes `prime` at every outlet, while `CULL_CLASS_DISCOUNT.lame_ewe` 0.55 is
  unreachable through the score.
- **Ledger/NAV effect**: the cull quote and carcass grade are overstated for a lame ewe.
- **Evidence class**: source-verified.
- **Fix**: derive the score inside `cullClassForHerd` from persisted hoof/footbath state
  (or pass `lamenessScoreForHerd` from every caller) so all outlets share one truth.
- **Positive regression**: sound ewe -> `prime`, full quote.
- **Negative regression**: ewe with score 2 -> `lame_ewe` and the 0.55 cull discount /
  carcass demerit at `manage_livestock action=sell`, `cull_livestock` and
  `send_to_processing`.

## F7 (Medium) - Manure handling wage is posted only for swine

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night block
  `if (night && herd.speciesId === 'swine' && headAfterFox > 0)` (line 1689), with
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY` 1
  (`src/farmbench/engine/livestock-constants.ts`). The sheep manure accrual itself is
  `finalizeHerdTick` (`manureKgPerHead`), and `remove_manure` prices handling on demand
  through `src/farmbench/engine/grazing.ts#manureHandlingEconomics`.
- **Persisted before/after**: sheep manure kg accrues; no labor/cash entry posts.
- **Ledger/NAV effect**: sheep handling cost is understated by 1c/head/night relative to
  swine; NAV slightly overstated.
- **Evidence class**: source-verified.
- **Fix**: post the handling wage for every species with captured manure (or document
  that grazing capture is unpaid and remove the swine special case).
- **Positive regression**: swine Night posts `labor` debit / `cash` credit.
- **Negative regression**: 80 sheep with positive manure kg -> after the fix the same
  entry posts 80c; currently zero.

## F8 (Medium) - `enableDisposalCompounding` is documented as the gate but never read

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`
  (no flag check), called unconditionally by
  `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` and
  `src/farmbench/engine/finance-system.ts` (line 176). The flag is declared on
  `ExtendedSystemsState` and only validated by `state/invariants-extra.ts`.
- **Persisted before/after**: an undisposed death movement past the severe deadline
  posts a nightly `fines`/`cash`/`accounts_payable` charge and can seed an `enteric`
  disease, on every run, regardless of the flag.
- **Ledger/NAV effect**: ongoing fines/liability and possible disease on standard runs
  that the design docs say should only preview the charge.
- **Evidence class**: source-verified; the gated design is committed-artifact
  (`lat.md/livestock-systems.md`, "Disposal compounding and pen recovery actions").
- **Fix**: branch on `state.extendedSystems?.enableDisposalCompounding === true` inside
  `advanceDisposalCompounding` (preview-only otherwise), or delete the flag and update
  the docs if always-on is intended.
- **Positive regression**: flag absent -> `disposalCompoundingPreview` reports the
  would-be charge and the ledger is unchanged.
- **Negative regression**: flag true -> the charge posts once per night, capped at
  30,000c, and replay of the same night is a no-op.

## F9 (Medium) - The species-chore claim guard is single-slot

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` guard
  `detail.lastChoreId === choreId && same year/day/phase`.
- **Caller chain**: `perform_species_chore` (`src/farmbench/tools/registry/species-husbandry.ts`).
- **Persisted before/after**: `hoof_check` -> `lastChoreId='hoof_check'`; `parasite_check`
  -> `lastChoreId='parasite_check'`; a second `hoof_check` in the same phase passes the
  guard and pays 1,600c again, adding +2 health again (capped at 100).
- **Ledger/NAV effect**: repeated paid heals in one phase; the advertised one-claim guard
  is bypassed.
- **Evidence class**: source-verified.
- **Fix**: keep a per-phase set of claimed chore ids (or reuse `care.recentTasks` like
  `husbandry_task`'s `careTaskClaimedThisTick`).
- **Positive regression**: two consecutive `hoof_check` calls -> second `PRECONDITION_FAILED`,
  one 1,600c charge.
- **Negative regression**: `hoof_check`, `parasite_check`, `hoof_check` -> the third call
  is refused; currently it succeeds.

## F10 (Medium) - Ranging sheep face no ordinary fox raid; predation is entirely opt-in

- **Where**: `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` restricts the
  raid to `layer`/`broiler` (line 46) while the same function computes `ranging` for every
  species and `src/farmbench/engine/livestock-tick.ts` comments that range flocks face
  foxes. Sheep predation exists only through `src/farmbench/engine/predation.ts#registerPredation`.
- **Persisted before/after**: a ranging sheep flock with a broken fence and a fox-raid
  draw keeps its head; no predation event is written unless registered.
- **Ledger/NAV effect**: none by default; head/value not at risk.
- **Evidence class**: source-verified.
- **Fix**: extend the fox raid to sheep (bounded take share, `predatorProofed` holds it) or
  state explicitly that sheep predation requires `manage_predation`.
- **Positive regression**: predator-proofed sheep -> no loss and a `PREDATOR_PROOFED` notice.
- **Negative regression**: ranging unproofed sheep under the raid draw -> a bounded head loss and death movement (currently zero).

## F11 (Low) - Replacement herds do not carry copper stamps or per-head copper withdrawal

- **Where**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`
  carries disease, `quarantineUntilDay`, outstanding treatments, evasion marker and
  material-vector ids; it does not carry `copperDoseStamps`, `copperAttributionCapped`,
  or individual `diseaseId`/`withdrawalUntil*`.
- **Caller chain**: `buy_livestock replacesHerdId=<id>`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps`).
- **Persisted before/after**: retired herd keeps its copper stamps; the replacement starts with none. Reachable only when two same-species herd rows exist (buying normally merges into the first same-species herd).
- **Ledger/NAV effect**: the active enterprise can appear clean while the copper history sits on an inactive row.
- **Evidence class**: source-verified.
- **Fix**: carry copper stamps (capped union), the attribution flag and any active individual withdrawal stamps to the replacement, or refuse replacement while a copper withdrawal is active.
- **Positive regression**: replace a clean herd -> no new stamps.
- **Negative regression**: replace a copper-dosed herd -> the replacement's sale gate still reports the withdrawal.

## F12 (Medium) - Donation and neighbour sale assume no treatment withdrawal

- **Where**: `src/farmbench/engine/community.ts#donationOutletDecision` and
  `#neighbourSaleBlock` call `sharedOutletLotBlock` without `withdrawalActive`
  (`src/farmbench/engine/food-safety.ts#lotConsumptionBlock` then defaults to `false`).
- **Caller chain**: `donate` / neighbour sale tools -> community gate.
- **Persisted before/after**: a lamb lot from a withdrawn herd is accepted as a donation; the lot is removed and standing is credited, with no withdrawal refusal.
- **Ledger/NAV effect**: a blocked lot is laundered into standing instead of being held; no cash.
- **Evidence class**: source-verified.
- **Fix**: resolve `matchingWithdrawalActive` for the lot's product/source herds and pass it into the shared outlet gate.
- **Positive regression**: clean lot -> donation allowed.
- **Negative regression**: withdrawn-herd lamb lot -> `WITHDRAWAL_ACTIVE`, no donation record, no standing.

## F13 (Low) - Notice enabling tools misname the remedy

- **Where**: `src/farmbench/engine/livestock-tick.ts` `PADDOCK_PARASITE_LOAD` (no
  `enablingTool`) and `HERD_ATTRITION` (`enablingTool: 'manage_predation action=install controlId=electric_fence'`
  even when the realized loss is parasites or heat).
- **Persisted before/after**: no state change; the notice text is wrong or incomplete.
- **Ledger/NAV effect**: none directly; an agent may buy the wrong recovery.
- **Evidence class**: source-verified.
- **Fix**: set the parasite notice's `enablingTool` to `manage_livestock action=drench`
  and make `HERD_ATTRITION` name the dominant loss cause (predation -> `manage_predation`,
  parasite -> drench, heat -> shade/water).
- **Positive regression**: a parasite-only loss names the drench tool and it resolves in `enabling-tool-integrity`.
- **Negative regression**: a predation loss still names the predation tool.

## F14 (Low) - Two wool yield authorities disagree

- **Where**: `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` (3.5 kg, no
  caller) versus `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING`
  (8 lb, live in `shearingYield`). `lat.md/livestock-systems.md` publishes the former.
- **Persisted before/after**: none; the live clip uses 8 lb (3.63 kg).
- **Ledger/NAV effect**: a documented 3.5 kg authority would understate the live clip by about 3.6%.
- **Evidence class**: source-verified (constants) + committed-artifact (doc).
- **Fix**: keep one constant (`WOOL_KG_PER_HEAD` converted through `KG_PER_LB`, or delete it and fix the doc).
- **Positive regression**: `shearingYield(1).woolLb` equals `WOOL_KG_PER_HEAD / KG_PER_LB` rounded.
- **Negative regression**: a catalog/doc change to the published kg changes the live lot.

## Shared findings

F1, F2, F3, F4, F5 and F9 are sheep-specific in their live path; F7, F8, F10, F11, F12 and
F13 are shared livestock/outlet defects that this audit re-verified from the sheep side.
The beef-calf audit (`01-beef-cow-calf`) reports the shared ones under its own ids.

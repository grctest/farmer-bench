# Prioritized backlog (full stack, src-only)

> Location: `/workspace/farmer-bench/hmm/`.

Merged backlog from (a) my own findings in [01-critique.md](./01-critique.md) and (b) the 18 sweeps of `prompt_results` + `gameplay_ux_reports` summarized in [04-report-census.md](./04-report-census.md). Scope: `src/` only.

**Confidence tags:** `V` = I verified the cited code myself · `A` = verified by an audit pass (not line-reopened) · `R` = asserted by the reports only (source-cited there, not independently re-checked here). Every item below was reported at least once; `V/A` means independently confirmed.

**Priority:** **P0** blocks a trustworthy published score, crashes a run, or mints value · **P1** wrong money/physics on a reachable path · **P2** benchmark measurability and evidence · **P3** player-facing product/UX polish.

## The systemic picture (read this first)

1. **M1 - Economics are explicitly deferred (product decision).** Every entity/persona audit reports economic viability "not established". The operator has decided that this is the **back of the queue**: the priority is to make every system functional and correctly wired first, and economic values will be tuned later to make the game profitable and realistic. These findings are therefore parked in "Deferred by product decision" below, not triaged out. One prerequisite stays active: every economic magnitude must remain catalog-driven, single-authority and provenance-tagged so a later tuning pass can swap values without code changes.
2. **M2 - The engine computes; the UI never shows (huge cluster).** Across gameplay_ux and plan-prompt sweeps, engine-published values with no player surface outnumber actual engine misbehaviour. One projection fix at the Elysia/protocol boundary typically closes dozens of findings.
3. **M3 - Caller authority leaks at secondary paths.** Primary paths derive price/grade/capacity from state; secondary ones (honey storage, activation labels, contractor spray, water/milk labs, HPAI evidence, zone acreage) still trust the caller. This is the exploit class.
4. **M4 - Two authorities for one quantity.** Housing caps, split gates, water quality, dry-off day, tank temp, moisture dock, notice caps, pest thresholds - duplicates that have already drifted (see D/S findings).
5. **M5 - Per-tick vs per-day unit errors (the "4× cluster").** Quarter-day settlement multiplies many daily rates by 4 or runs day-only work four times: grid water/GDD/nutrient (B1), honey storage age and smoke taint (B15), soil N mineralization/denitrification/leaching, tile drainage hours, bloom-overlap days, apiary blowout rolls. This one class spans many files.
6. **M6 - Caps/invariants disagree with live writers (crash class).** Movement rows 257 vs 256, forecast records 500 vs 400, shop jobs unbounded vs 12, duplicate eco ids, integer inventory vs fractional kg lots, duplicate notice ids.
7. **M7 - Assurance layers are narrower than their names.** Green specs while the guarantee is false (result codes D1, seal A1, NULL hashes E2); docs claiming transactional batches while code applies independently (G6).

## P0 - integrity, crashes, exploits

| ID | Item | Area | Src | Conf | Fix |
|---|---|---|---|---|---|
| P0-01 | Raw run seed embedded in advice read ids (`advice:<seed>:…`) | farmbench | reports C | V | Hash the seed into the id (or use a run-local opaque token). |
| P0-02 | `reportKey = sha256(level:seed)` - seed recoverable offline | farmbench | reports H | A | Key by a salted commitment, not the raw seed. |
| P0-03 | Seed-disclosure guard defaults to no seeds and strips only nine key names | farmbench | reports H | A | Derive seeds from the season manifest by default; strip by shape, not name list. |
| P0-04 | V1 fairness verifier never receives attempts → publication can never pass | farmbench | A2 | V | Wire an attempts manifest into `ProductionVerifierInput`. |
| P0-05 | Release consumes `dist/validity-evidence-input.json`, no committed producer | farmbench | reports C | A | Generate it in CI from a real season. |
| P0-06 | Nightly gate runs after publish → cannot block the release | farmbench/scripts | reports H | A | Move before publication; fail closed. |
| P0-07 | Sealed result card does not bind runId/seasonId/score - seal transplantable | farmbench | A1 | V | Fingerprint the full scored tuple; version the seal. |
| P0-08 | `archivePath` in the scored seal; `archiveDigest`/`archiveContentSeal` never verified on read | farmbench | A4/A5 | V | Drop the path from the hash; verify the seal at read. |
| P0-09 | Operator-evidence "integrity" compares a declared field, never hashes the file | farmbench | A6 | V | Hash the bytes and compare to the pin. |
| P0-10 | `writeLeaderboard` rejects boards containing the `baseSeed` it collects | farmbench | A3 | V | Treat baseSeed as a commitment (or strip it). |
| P0-11 | ~29 handler result codes unregistered → scored as HARNESS_ERROR | farmbench | D1 | V | Register them; add a static extraction test. |
| P0-12 | Forecast retention 500 vs invariant 400 → 401st submission crashes the tick | farmbench | PFM-01 | A | One constant authority. |
| P0-13 | Movement slice pinned to 257 rows vs 256-row invariant → Night crash | farmbench | MV-1 | V | Slice to the cap after pinning the purchase row. |
| P0-14 | Hive-siting notice re-emitted every phase with a phase-free id → duplicate-id crash | farmbench | B7 | V | Emit once per day through `uniqueNoticeId`. |
| P0-15 | Caller `recordId` can duplicate ecosystem records → invariant crash next sweep | farmbench | reports C | A | Allocate ids from a high-water mark; ignore caller ids. |
| P0-16 | Hub requires integer inventory quantities while mass-lot writers store fractional kg | farmbench | reports H | A | Make the hub unit-aware (or round at the writer). |
| P0-17 | Completed shop jobs never pruned vs 12-job cap | farmbench | MSH-14 | A | Prune terminal jobs. |
| P0-18 | HPAI report unlocked by any non-empty `evidenceArtifactId` | farmbench | H2 | V | Resolve against approved persisted evidence. |
| P0-19 | Honey storage revalues every honey lot from caller climate/quality args | farmbench | D2/HNY-06 | A | Derive from persisted state; echo caller values as ignored. |
| P0-20 | Intercrop grazing mints feed-reserve value + manure above any cash outlay | farmbench | F-60-01 | V | Value forage from its cost basis or consume inventory. |
| P0-21 | Conservation easement enroll→terminate→re-enroll mints ~80 % per cycle | farmbench | CE-01/CL-1/67-F67-1 | V* | One enrollment per field-year; clawback vs payment reconciliation. |
| P0-22 | Immediate contractor spray bypasses inventory/label/PPE/certification gates | farmbench | H6 | V | Route through `createSprayWorkOrder` gates. |
| P0-23 | `configure_machine` re-charges already installed factory options and inflates NAV | farmbench | H3 | V* | Filter to new option ids before pricing/posting. |
| P0-24 | `milk_screen` lets the caller clear a persisted antibiotic positive; water lab persists caller nitrate/salinity | farmbench | H7 | A | Derive from seeded engine state / persisted lab records. |
| P0-25 | Feed-safety disposal posts a reversed ledger entry (inventory debit, feed credit) | farmbench | H5 | V | Debit feed/losses, credit inventory. |
| P0-26 | Delivered yard diesel lots are ungraded → refuel refuses, tank unusable | farmbench | FL-1/IB-1 | A | Stamp fuel grade on delivery. |
| P0-27 | Root clamp "protected" persisted for free while a paid path exists | farmbench | F24-01 | A | Charge the paid authority or clamp the flag. |
| P0-28 | `seed_receipt:<lot>` marker has no writer → `relicense_seed` unreachable | farmbench | SP-B | A | Write the receipt on certification/sale, or drop the gate. |
| P0-29 | CRP and ecosystem-credit enrollments can stack on the same acres | farmbench | reports H | A | One cross-program conflict authority. |
| P0-30 | Honey residue hold cleared by caller `verified: true` | farmbench | reports H | A | Re-sample / disposal evidence only. |
| P0-31 | Seller shortfall is recorded as a *buyer* default, lowering the farmer's own standing | farmbench | 27-F1/35-F4 | A | Separate seller-shortfall and buyer-default records. |
| P0-32 | Covenant-breach markers are permanent (refused sale, unconsented draw, term/line default) | farmbench | LEND-01/OL-C/TERM-B/LIEN-B | A | Clear on cure; key by year and cause. |
P0-33 | Whole-batch rejection leaves dangling native `tool_calls` | farmbench | D14 | V | Pad one envelope per call or rewrite the assistant turn. |
| P0-34 | Batch semantics: docs promise rollback, code applies independently (`restoreSessionMutable` never called) | farmbench | G6 | V | Decide one contract; fix docs or wire rollback. |
| P0-35 | Land-enterprise annual payment counted in NAV though already received as cash | farmbench | CE-02 | A | Remove from the NAV bucket or from cash. |
| P0-36 | Insurance settles after disaster aid without netting → combined recovery can exceed the cap | farmbench | reports H | A | Read one shared recovery key at both settlements. |

## P1 - wrong money or physics on reachable paths

| ID | Item | Area | Src | Conf |
|---|---|---|---|---|
| P1-01 | Grid tick gets 3 of 4 daily phase budgets (water/ET/GDD/nutrient) | farmbench | B1, reports | V |
| P1-02 | Coverage-driven dirty selection discards rain/hail/zone-commit dirty chunks; zero-weight close can zero qDay | farmbench | H8 | A |
| P1-03 | Sharded Night close not bit-identical (layer stride + merge order) | farmbench | B10 | A |
| P1-04 | Fallow Night leaves running accumulators and cached quality stale | farmbench | B11 | A |
| P1-05 | Zone-commit raster deltas are process-global (cross-session bleed); Night applies without dirty marking | farmbench | H9/readiness #9 | A |
| P1-06 | Soil N mineralization/denitrification/leaching daily rates applied per quarter-day tick | farmbench | reports, M5 | A |
| P1-07 | Tile drainage called without quarter-day hours (up to 4× design drainage) | farmbench | reports | A |
| P1-08 | Honey storage days/smoke taint accrue 4×/day | farmbench | B15 | A |
| P1-09 | Herd mortality write-down uses net head and can raise value after deaths | farmbench | B4 | V |
| P1-10 | Predation kills remove head but never book value / post a loss | farmbench | B5, reports | V |
| P1-11 | HPAI 14-day milk hold applied as 14 ticks (3.5 days) | farmbench | B8 | V |
| P1-12 | Per-head tables never compacted; `ensureIndividuals` early-returns on stale rows | farmbench | B14 | A |
| P1-13 | Bloom windows use a January-based month/diem formula on a March-based crop year | farmbench | B6, reports | V |
| P1-14 | Dry-off authority split: tool 245 days vs alert/horizon 305 | farmbench | reports | A |
| P1-15 | Winter colony ration target 15 kg (catalog) vs 27.2 kg (calibrated) | farmbench | reports | A |
| P1-16 | Winter colony loss removes colonies without a ledger write-off | farmbench | B19 | V* |
| P1-17 | Tax basis recorded under catalog id and machine id → ~2× basis, lower tax | farmbench | C1 | V |
| P1-18 | Taxable income not year-scoped; ledger not auto-closed at year end | farmbench | C2 | A |
| P1-19 | Tax position reads prepayments from the wrong account; `prepaid_taxes` missing from NAV | farmbench | C3 | A |
| P1-20 | Covenants use debtCents only, omitting term loans | farmbench | C4 | V |
| P1-21 | Covenant breach unreachable at day-275 rollover (markers written from day 306) | farmbench | C5 | V |
| P1-22 | Uncured breach defaults an arbitrary first term loan, quarantining it forever | farmbench | C6 | A |
| P1-23 | Payable wall drops already-overdue obligations | farmbench | C7 | V |
| P1-24 | Contract delivery swallows all errors as seller shortfall; buyback bypasses cash check; lien item never settles | farmbench | C8/C9 | A |
| P1-25 | Co-op default debt keyed by year → unrepayable next year | farmbench | C10 | A |
| P1-26 | Terminal payout subtracts property tax twice | farmbench | C11 | A |
| P1-27 | Harvest moisture drydown reads the wrong weather day (one-based ordinal inverted as zero-based) | farmbench | B2 | V |
| P1-28 | NaN rotation penalty (interval 0, same-year replant) | farmbench | B3 | V* |
| P1-29 | Roll leg can stack yield penalties on repeated wet passes | farmbench | B12 | A |
| P1-30 | Cell water kernel skips the scalar oracle's tile floor | farmbench | B9 | V |
| P1-31 | Free default well/right outclasses priced water sources | farmbench | reports H | A |
| P1-32 | Surface drought cut not applied to a held right; re-purchase resets used ML | farmbench | reports | A |
| P1-33 | Staged outdoor grain lots priced ~0.21 %/day instead of ~2.4 % (branch order) | farmbench | reports H | A |
| P1-34 | Silo-heating Night predicate assumes 25 °C without a probe | farmbench | reports | A |
| P1-35 | Mycotoxin priced at 20 °C in sales readout vs 25 °C storage/Night | farmbench | reports | A |
| P1-36 | Zoned harvest settles `soilClassMultiplier: 1` → class ceiling bypassed | farmbench | reports H | A |
| P1-37 | Zoned flower harvest bypasses the cooler gate | farmbench | reports H | A |
| P1-38 | Dryer asset cannot be acquired/sold/valued; service helper has no caller | farmbench | reports H | A |
| P1-39 | Stock-water reserve report disagrees with the live water path | farmbench | B17 | A |
| P1-40 | Grazing-days readout omits acres→ha conversion | farmbench | B16 | V |
| P1-41 | Disposal compounding only once per carcass, not nightly | farmbench | B18, reports | V* |
| P1-42 | Poultry/layer/broiler HPAI natural draw ~0.1 %/yr (near-unreachable) | farmbench | reports | A |
| P1-43 | Winter wheat cannot mature in a 365-day run (harvest horizon 730) | farmbench | reports C | V (docs) |
| P1-44 | Perennial blocks bear at 3-5 years vs 1-year scored horizon (product boundary or bug - decide) | farmbench | reports H | A |
| P1-45 | Heat-dome / flowering-heat thresholds effectively unreachable under live weather | farmbench | reports H | A |
| P1-46 | Monthly weather normals total 805 mm vs 959 mm Ames anchor | farmbench | reports H | A |

## P2 - benchmark measurability and evidence (the credibility program)

| ID | Item | Conf | Why it matters |
|---|---|---|---|
| P2-02 | Ranked-sample sufficiency with an independent V10 verifier (evidence JSON is currently self-asserted) | A | A one-run board can publish. |
| P2-04 | Performance: empty profile passes; REQUIRED_PROFILE_LABELS unused; grid Night tick ~2 s vs 50 ms budget | A | A regression in a missing hot path is invisible; the budget is not achieved. |
| P2-05 | V8 accepts a partial self-declared metric list; must derive from band evaluation | A | Validity can pass on one metric. |
| P2-06 | Persona lenses use hash-derived synthetic deltas presented as multi-seed holds | A | Evidence overstates measurement. |
| P2-07 | Executed exploit coverage runs read tools, not bot strategies | V | V13 executed evidence is a proxy. |
| P2-08 | Nightly harness must run in CI (currently optional, after publish) | A | Randomized invariant testing is not on the release path. |
| P2-09 | Multi-year product boundary: 365-day horizon vs 3-5-year perennials/winter wheat - extend horizon, add cheap multi-season mode, or state the boundary in the report | reports | Half the perennial findings are "cannot happen inside a year". |
| P2-10 | Provenance completeness: opt-in flags absent from provenance/adapter digest; hardcoded `livestockDetail: 'cohort'`; ruleset/cell-size not rankability-checked | A | Runs with different physics can share a leaderboard row. |
| P2-11 | **Tuning readiness (prerequisite of the deferred tuning program):** every economic magnitude catalog-driven and single-authority; migrate hard-coded economic literals found by the audits into the catalog; keep the provisional/source registers complete so a later value swap is one reviewed data change | A | If values are scattered in code, the later profitability pass becomes a rewrite instead of a retune. |

## P3 - UI/UX program (Astro web client + Elysia server)

The gameplay_ux corpus is effectively a product spec. Grouped workstreams, each with representative sources:

- **U1 Projection completeness** - engine values never surfaced (hundreds). Start with one change: a generic "desk slice" audit that diffs `Observation`/`TurnContext` fields against rendered components; fix the biggest misses: cure/clamp clocks, grade/moisture/premium stacks, poultry next actions, NPC demand, beneficial views, nutrient runoff, weather on the desk, withdrawal clocks on product surfaces.
- **U2 Receipts and previews** - deal-before-commit, cash before→after, settled vs estimate, shortfall/default preview, per-call batch fate (sales-48..53, plan-prompt, walkthroughs).
- **U3 Honest states** - never render unknown as 0; stale-quote state; "not published" distinct from zero; disabled options keep their reason (many).
- **U4 Raw ids / tool names / JSON on player surfaces** - `get_elevator_slots` on all 58 ux reports, `husbandry_task`, colony/lot ids, `EngineSlice` under Market (gameplay_ux sweep #1).
- **U5 Clocks and deadlines** - PHI/REI/plant-back, margin calls, insurance 72 h / 7-day / 60-day, delivery windows, contract expiry.
- **U6 History, audit and replay** - no timelines, per-entity history, decision traces, AI cockpit replay (walkthroughs; plan-prompt 45+).
- **U7 Accessibility** - 360 px axe serious violations (~20 reports), 28 px touch targets, keyboard paths, tablist arrows, reduced motion.
- **U8 Teaching** - glossary/hints/empty states/tutorial beats (50+ reports; doc-only, batchable).
- **U9 Form and schema parity** - schema-backed forms, bounded inputs, pickers not free text, UI args accepted by the tool (dry_run advertised but rejected, D5).
- **U10 Season recap** - per-enterprise sections, settled vs estimated money, decision log (68 reports).
- **U11 Server projection fixes** - one Elysia/protocol fix per cluster (cure clock, grade, clamp days, NPC demand, beneficial views) closes dozens of UI findings.

## Crosswalk: my findings independently re-reported in the corpus

| hmm | Re-reported by | Status |
|---|---|---|
| B1 grid 3/4 phases | environmental-v2, readiness-v6, extra-readiness | confirmed |
| B6 bloom calendar | environmental-v2 | confirmed |
| B15 honey 4×/day | environmental-v2, readiness-v6 | confirmed |
| B18 disposal compounding | consequences, herd entities | confirmed |
| B19 winter loss no write-off | entity-readiness | confirmed |
| B5 predation no write-off | environmental 30 | confirmed |
| D2 honey storage caller climate | readiness-v6, environmental-v2, entity honey | confirmed |
| D1 unregistered codes | entity-readiness (6 entities), testing-readiness | confirmed |
| A2 V1 no attempts | extra-readiness | confirmed |
| H8 process-global zone deltas | readiness-v6, testing-readiness | confirmed |
| G6 batch rollback docs | testing-readiness (5 audits) | confirmed |
| Dry-off split | entity dairy, readiness | confirmed |
| Perennial horizon | entity + ux | confirmed |
| Winter wheat 365d | entity + v6 | confirmed |

Findings so far only from my own passes (not re-reported): the seal-transplant gap (A1), the net-head mortality overwrite (B4), the phase-free hive notice id (B7), canonical array holes (F5), invariant seams bypassed (E4), `listRunIdentities` never listing runs (H1), and the operator-evidence self-attestation (A6 - which the catalog provenance persona does circle as "register reports its own hash").

## Report claims that did not survive verification

Keep these to avoid re-work: `vernalization unread by anything` (read at `winter-wheat-card.tsx:140`), `marginCallYearIndex stored but unread` (read at `market-system.ts:1373`), `rate_l_ac bypasses the label max-rate block` (normalization happens first; a related gap exists on the work-order path), `sow has no breeding window` (it does), `farmPlanDesk has no consumer` (consumed at `finance-desk.tsx:875`), `weedRiskView missing` (symbol does not exist - likely renamed), `haul_load requires no booking` (it returns `SLOT_REQUIRED`).

## Contradictions that need one decision each

1. **Batch rollback**: code + two specs say independent/per-call atomic; `lat.md/tools.md` says batch rollback. Update the docs (recommended) or wire `restoreSessionMutable`.
2. **Perennial horizon**: a Medium bug to one audit, an explicit product boundary to another. Decide, then document.
3. **Honey residue severity**: Medium in one pack, High in another (the evidence supports High).
4. **Dry-off day**: 245 vs 305 - one calibrated authority must win.
5. **Notice caps**: two different caps (observation actionable-first vs prompt newest-25) - unify or rename.
6. **Advice error band**: one audit argues it contains truth; the module comment says it is not a guaranteed bound.
7. **`-0` hashing**: code normalizes to `0`; two docs say it is rejected. Fix the docs.

## Deferred by product decision: economics and calibration

The operator has explicitly deferred economic-viability work to the back of the queue: first make every system functional and correctly wired; later, swap economic values until the game is profitable and realistic. These items are parked, not dropped, and the active queue above deliberately excludes them.

| ID | Parked item | Source | Prerequisite before starting |
|---|---|---|---|
| D-01 | Fixed-seed economics lane per enterprise with a published margin band (was P2-01) | universal report theme | P2-11 tuning readiness + functional completeness (no open P0/P1) |
| D-02 | Profitability tuning pass: rebalance catalog and engine economic constants until the reference year and every enterprise lane are profitable within band | product decision | D-01 lanes exist; calibration bands reviewed |
| D-03 | Calibration blockers (market-analyst accuracy/bias, waterlogging) and retrieval-backed sources for all register rows (was P2-03) | validity + catalog | operator data; can start any time but does not gate functionality |

The reports' "economic viability not established" findings should be tagged `deferred` during triage so they do not consume capacity in the functional backlog. The one economics-adjacent item that stays active is **P2-11 tuning readiness**, because it is about wiring constants correctly, which is exactly the current focus.

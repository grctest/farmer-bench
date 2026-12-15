# Prompt: strawberry planting block (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `strawberry` perennial block (Strawberry planting, 400 chill hours, 1-year bearing, 600,000¢/acre establishment, 14,000 lb/acre at 110¢/lb)**. This is the only perennial that can bear inside a 365-day horizon and its yield/price are tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`. The question is whether **one strawberry block** is simulated end to end: catalog exclusion, establishment, training and thinning, the one-year bearing gate, the provisional yield/price provenance, harvest grade and sale, NAV and removal, and the alerts that make it a real in-year enterprise rather than a label.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md` — Orchard and perennial husbandry; Soil; Yield and harvest.
- `lat.md/land-water.md`, `lat.md/crop-operations.md` — Parcel/field state, site and post-harvest handling.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md` — Fruit grading, sale, ledger and Night settlement.
- `lat.md/scoring.md`, `lat.md/invariants.md` — Block NAV, structures and state invariants.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed orchard tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for strawberry planting block is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with a strawberry planting as its one perennial that can actually sell fruit in-year. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent establishes, trains, prunes and thins, harvests at grade, sells the FRUIT lot and checks that the provisional yield/price is flagged as unverified. The block is multi-year state, not a specialty-crop strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for strawberry planting block

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these perennial block-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog exclusion and discovery.** The block id is `strawberry` (Strawberry planting, 400 chill hours, dormancy window 340–60, thinning 90–150, bearing at 1 years, 600,000¢/acre establishment, 110¢/lb fruit). Verify `PERENNIAL_PROFILES` loads `strawberry`, `isPerennialCropId`/`isTrainingSystem` admit it, `get_perennial_profiles` exposes it, and that orchard ids are genuinely absent from the annual crop catalog so no `plant_crop` path can silently accept one. Check the display facts are state/catalog-derived rather than caller-supplied.

2. **Establishment and block creation.** Trace `establishBlock`: empty field, valid training system, cash ≥ `acres × establishmentCostCentsPerAcre`, a `perennialBlock` with `establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct` and empty yield history, plus a structure `PERENNIAL-<fieldId>` at condition 100 with resale `perennialBlockValueCents`. Verify the `equipment`/`cash` ledger posts once and a failed establishment rolls back.

3. **Training system and crop load.** Verify `TRAINING_SYSTEMS` (`open_center`, `vertical_shoot`, `pergola`, `spur_pruned`) and `TRAINING_SYSTEM_FACTORS` (1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92) change both yield and establishment cost, that `thinFruit` accepts only a finite 0–100 `cropLoadPct` inside 90–150 and once per year, and that a caller cannot set a crop load that bypasses the overload penalty.

4. **Dormant pruning and annual work.** Verify `pruneBlock` enforces the dormant window 340–60 and the once-per-season `lastPruneSeasonStartYear` guard, charges `acres × pruneCostCentsPerAcre` through `applyBlockWork`, and that an unpruned block actually suffers the `perennialBlockFactor × 0.85` penalty at harvest rather than only emitting a notice.

5. **Multi-year maturation and the bearing gate.** Verify `harvestBlock` returns `NOT_BEARING` while `clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (1 for strawberry), and that the 365-day horizon honesty is preserved: a block that cannot bear within one run must be reported as a capital/NAV play, not a fake harvest. For `strawberry`: a one-year bearing gate that permits an in-year harvest, but `FAST_BEARING_PERENNIAL_PROVISIONAL` marks its yield and price unverified.

6. **Yield factor mechanics.** Verify `perennialBlockFactor`: base `0.25 + age/(bearingAgeYears×1.5)`; unpruned ×0.85; overload `×(1 − min(0.25, (load−target)×0.005))`; biennial `×(1 − biennialStrength=0.05)` only when last > mean over **non-advisory** history; noise ×(0.97 + noise×0.03); clamp [0.6, 1.2]; round 1e-3. Confirm every term is consumed in `agronomy.ts` and persists on the block.

7. **Harvest and grade.** Verify `harvestBlock` applies the grade thresholds ≥0.85 US No. 1 / ≥0.7 US No. 2 / else sample with factors 1 / 0.85 / 0.65, mints a `FRUIT-<fieldId>-<year>` lot, respects the age gate and does not double-harvest a year. Check the score and `advisory` flag stored by `recordBlockYield` are bounded to `MAX_BLOCK_YIELD_HISTORY = 4`.

8. **Sale and outlet gates.** Verify `sellPerennialFruitLot` prices from `round(lot.valueCents / lot.quantity)` with no external quote, honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, and that any other outlet that accepts the fruit lot applies the same grade and lien gates. A caller-supplied price or a bypass sale is a money-mint finding.

9. **NAV, value and removal.** Verify `perennialBlockValueCents = max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`, that the block structure contributes to `computeNav` undepreciated, and that `removeBlock` removes exactly that structure and credits `salvageValueCents` once. Flag the documented-but-false claim that salvage is age-based: source has no age term, so the audit must call this a documentation defect if confirmed.

10. **Alerts and observation.** Verify `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with severity `late > 30 days` and enabling tools `prune_perennial_block` / `thin_perennial_fruit`, and that `buildObservation` surfaces the block's age, load, prune/thin due dates and next tool.

11. **Failure modes and recovery.** Enumerate a non-empty field, insufficient cash, out-of-window prune/thin, repeated work in one year, a NOT_BEARING harvest, a low grade, a lien-blocked sale and a stale structure after removal. Verify each rejection is specific, non-destructive and recoverable, and that no failed action mints a lot or cash.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year for `strawberry` through establishment, annual prune/thin, any bearing harvest and sale, NAV and removal, then repeat into a second year to prove age, history and block structure persist and `assertStateInvariants` holds. Report technical support and economic viability separately; never infer profitability from one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#PerennialCropId`, `#isPerennialCropId`, `src/farmbench/catalog/schemas.ts#CROP_IDS` — that `strawberry` exists as a block crop and not as an annual catalog crop.
- `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#harvestBlock` — that every paid action changes persisted block state and ledger once, with the exact windows and once-per-year guards.
- `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`, `src/farmbench/engine/agronomy.ts` — that the yield factor reaches settlement and history is bounded and non-advisory where required.
- `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#perennialBlockValueCents`, `#removeBlock`, `#blockStructureId`, `src/farmbench/engine/lender.ts#lienSaleGuard` — that sale, NAV and removal are caller-proof and single-posting.
- `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants-extra.ts` — that tools are exposed once, alerts are actionable and state survives the tick.

## 5. Scope guardrails

Keep scope on the `strawberry` block and the state that makes it a multi-year asset. Audit parcels, labour, bins and buyers only where a block action directly depends on them. For `strawberry`: a one-year bearing gate that permits an in-year harvest, but `FAST_BEARING_PERENNIAL_PROVISIONAL` marks its yield and price unverified. The provisional `FAST_BEARING_PERENNIAL_PROVISIONAL` tag on strawberry yield/price is an explicit unverified claim; an audit that finds it advisory-only has done its job.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/perennial/strawberry-planting/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/weather.ts#cropCoefficient`, `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`.
Changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/crop-quality.ts`.
Resolved in current source (do not re-report as open):
- ST-F1/F2 are resolved: score validation and clamp plus corrected no-age-adjustment description and resale credit.
- ST-F3 is resolved: the `FAST_BEARING_PERENNIAL_PROVISIONAL` tag now carries harvest to sale and is disclosed by the profile tool.
- ST-F4 is resolved: `crop_id` alias and owner-hour disclosure; `FROST_TENDER_CROPS` covers strawberry frost exposure.
Remaining caveat: provisional yield/price remains an unverified marker (ST-01) and the NAV/salvage basis gap is still open; no runtime probe was performed.

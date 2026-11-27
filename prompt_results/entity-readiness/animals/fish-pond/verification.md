# Verification — fish pond / aquaculture audit

## 1. Contract compliance

| Requirement | Status |
|---|---|
| Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `.cache/**`) plus root `README.md` and `CHANGELOG.md` | Done. Current map (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) treated as implementation map; `plans/`, `deferred/` not used for status |
| Source-first | Done. All 13 findings were derived from current `src/` before any prior audit; no prior audit folder was opened |
| No `bun test`, full check chain, live provider or dispatcher probe | Complied. Runtime marked **not re-probed** |
| Fixed seed / ruleset / opening / horizon recorded | Seed 3, `standard`, canonical standard opening, 365 days / 1,460 ticks (README.md) |
| Deliverables only in `entity-readiness/animals/fish-pond/` | Done; sibling folders were not touched |
| No source/tests/catalog/config/lat.md modification | Complied |
| Evidence labels on material claims | Applied per stage; labels defined in README.md |

## 2. Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | All handler, registry, schema, invariant, ledger, scoring, Night and observation claims; all 13 findings; all source arithmetic |
| `committed-artifact` | `catalog/data/animals/animals.json` (no fish), `catalog/provisional.ts` (180¢/lb), `catalog/source-register.ts:1315-1326`, `lat.md/*` design intent, `docs/reference/scripted-year-baseline.json`, `lifecycle-drivers.ts#aquaculture_year` |
| `runtime-probed` | **None** — no dispatcher/session run was executed for this entity |
| `historical` | None — no prior audit consulted |

Committed artifacts are dated evidence, not proof that today's source behaves identically. No runtime success is claimed anywhere in this audit.

## 3. Required trace coverage

| Trace element | Stages covering it |
|---|---|
| Public tool/action + exact schema | 1–12 (generated fallback schemas enumerated in stages 1, 2, 3, 6, 7, 9) |
| Registration / availability predicate | 1–12 (`registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`) |
| Handler | 1–12 (`animal-enterprises.ts` handlers + `crop-animal-expansion.ts` invocations) |
| Engine mutation | 1–12 (ledger postings, state spreads, pond/lot writes) |
| Scheduler / Night caller | 2, 4, 5, 6, 7, 10, 11, 12 (`systems.ts#createAquacultureSystem:114-124`, `tick.ts:34,103`) |
| Persisted state + invariants | 1–12 (`FishPondState`, `assertExpansionState`, `assertStateInvariants`) |
| Observation / alert | 1–12 (`fishPondStatus`, `observe-views.ts`, `observe-alerts.ts`, `profit-opportunities.ts`, `get_lifecycle_chain`) |
| Ledger / NAV settlement | 1–5, 8, 9, 10, 12 (`postLedgerEntry` ×4, `scoring.ts#computeDetailedNav` structures bucket) |
| Exact source symbols with file:line | Every stage and every finding |
| Evidence class | Every stage matrix row and evidence paragraph |

## 4. Caller/consumer checks performed

- **Callers of helpers:** `advanceAquacultureNight` has one canonical caller (`systems.ts#createAquacultureSystem`); the public `advance_aquaculture_night` tool is read-only preview. `createFishHarvestWorkOrder` has one caller inside `harvest_fish_pond`. `POND_WATER_L_PER_ACRE_DAY`/`waterLPerAcreToday` have a writer but no reader. `fishProvisionalPrice` is consumed at harvest and sale. `CARE_TASK_SPECS` has no pond entry; `livestockSaleGate`/`herdWelfare` have no fish callers.
- **Duplicate registrations:** `TOOL_REGISTRY` asserts unique names (`registry.ts:432-441`); fish tool names each appear once.
- **Schema parity:** provider-facing generated schemas omit `workOrderId` for `harvest_fish_pond` while dispatch validation admits it (FP-07); fish tools have no `REQUIRED_TOOL_ARGS` groups.
- **Caller-controlled economics:** no caller price, capacity, grade, health or water-adequate argument reaches a fish handler; the only caller-controlled numbers are `acres`, `fingerlings`, `quantityLb` and `pondId`, each bounded by state.
- **Units/integers:** `fingerlings` and `quantityLb` are safe integers (`animal-enterprises.ts:514,746`); `valueCents` rounded (`:615-619,775`); care and capital scaled by acres (`:447,696`) with no fractional cent posting.
- **ID uniqueness:** `uniqueNoticeId` used for pond, work-order, notices and lot ids (`animal-enterprises.ts:289,334,456,620,701`); invariant does not enforce pond-ID uniqueness (FP-10).
- **Phase/horizon:** fish tools are `M/A/E` (status/preview `*`); Night growth is phase-gated (`clock.phase==='night'`, `:324`); season window 60–330 contains 120-day growth; no season gating (FP-06).
- **Tick persistence:** pond fields and inventory persist through `runTick` and `assertStateInvariants` (`tick.ts:103`); source inference only, not runtime-probed.

## 5. Verdict reconciliation

- Overall **Partially functional**: the loop is exposed, executable and settles cash/NAV, but five High gaps (grade at sale, water demand, mortality removal, feed mechanic, season gating) prevent a full-pass classification.
- Technical support **Partially functional**: build/stock/Night/harvest/sale are real and wired; care capacity, water, season, mortality disposal and aftermath are partial or absent.
- Economic viability **Not viable** from source arithmetic (270¢ maximum payable vs 300¢ charged per stocked fingerling before mortality/care), with no published fish reference result. Seed choice does not change this inequality.

## 6. What would change the verdict

1. Runtime dispatcher probe (explicitly unauthorized here) showing a complete seed-3 build→stock→120 Night→activate→harvest→sell run settling cash and surviving the next tick would upgrade only the *runtime* evidence class — it would not remove the source defects.
2. Fixes for FP-01–FP-06 would make technical support "Fully functional"; a positive, published fixed-seed fish NAV delta (FP-12) would be needed to claim economic viability for any seed.
3. A closed `ANIMAL_IDS` union (FP-13) would convert fish exclusion from a data fact to a schema guard.

## 7. Lat knowledge-graph check

Per the prompt's HARD constraint, `lat.md/` was read but **not modified**; no new sections were added. `lat check` was invoked read-only twice and returned `Check failed` with no diagnostic output; no `lat` CLI is installed in the workspace to obtain details. Since this audit wrote only files under `entity-readiness/animals/fish-pond/` and made no `lat.md/` edits, the failure is recorded as a pre-existing/unresolved graph-validation condition rather than an audit-induced change. This does not affect any source-verified finding in this report.

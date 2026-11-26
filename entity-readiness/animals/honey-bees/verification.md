# Verification — honey-bee colony audit

## Process

1. Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. Did not read `plans/` or `deferred/` for status.
2. Formed all findings from current `src/` and catalog JSON **before** consulting prior audits. `lat search` returned no results (no semantic-search key configured); used `lat locate`/direct reads and exact `file:line` grep instead.
3. Consulted prior `agent-readiness*/honey-farmer/*` material only after the source findings were fixed, for Finding-ID continuity; no status was inherited from it.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for every stage.
5. Did **not** run `bun test`, the full check chain, any live provider, or any dispatcher probe. No source, test, catalog, config or `lat.md/` file was modified. No sibling audit folder was touched.

## Persona parameters used for source arithmetic

| Parameter | Value |
|---|---|
| Seed | `honeybee-audit-seed-2026` (recorded persona seed; no probe executed) |
| Ruleset | `standard` (dispatcher still assembles apiary system via `runner/dispatcher.ts:390`) |
| Opening scenario | Fresh `createRun` state, `state.apiary = []`, apiary catalog loaded from `catalog/data/apiary/apiary.json` |
| Horizon | 365 days × 4 phases = 1,460 ticks; nectar season days 60–240 |
| Evidence cutoff | Current working tree at audit time; committed reference figures are dated artifacts, not current-source proof |

## Claim-label ledger

| Claim | Label | Basis |
|---|---|---|
| `bees` catalog row, 25,000¢ hive value, 30-colony ceiling, 20,000 start population, 80% health, 0.1 mites, 0.08 kg/day nectar days 60–240 | source-verified | `catalog/data/animals/animals.json`, `catalog/data/apiary/apiary.json` |
| `buy_livestock` rejects `bees` and redirects to `manage_bees establish` | source-verified | `tools/livestock/registry-livestock-sales.ts:1130-1136` |
| Establish charges 25,000¢, enforces 30, writes a colony into `state.apiary` | source-verified | `tools/livestock/registry-livestock-bees.ts:116-194` |
| Apiary tick system is assembled in standard dispatcher runs and runs in canonical order | source-verified | `runner/dispatcher.ts:390`, `engine/systems.ts:145,187-189`, `engine/tick.ts:26-43` |
| Drift 0.1 / health loss 5, near-bloom 1.15, water 1 L/tick, siting hazard debits | source-verified | `catalog/data/apiary/apiary.json`, `engine/bees.ts:104-115,872-930,1198-1204`, `engine/apiary-quality.ts:621-671` |
| Varroa peak ~day 190, queen failure 0.175, requeen 25 days, winter loss 25–35% | source-verified | `engine/apiary-quality.ts:48-54,88-99`, `engine/bees.ts:830-852,1230-1291`, `engine/calibrated-livestock.ts:283-321,363+` |
| Honey grades A/B/C/processing with 1.0/0.9/0.72/0.4 and smoke taint ≥55 onset | source-verified | `engine/apiary-quality.ts:46,73-85,123-175` |
| Pollination factor reaches crop yield via field quality/phenology | source-verified | `engine/agronomy-field-weather.ts:8-31`, `engine/agronomy.ts:661,726,1330`, `engine/phenology.ts:541-562` |
| Contract settlement posts cash once and books a 25% fee for undelivered contracts | source-verified | `engine/bees.ts:1312-1441`, `engine/state/invariants-livestock.ts:415-516`, `engine/apiary-booking-fee.ts:1` |
| All 13 findings | source-verified | Exact `file:line` evidence in `findings-and-fixes.md` |
| Published whole-farm reference result (seed 3 profitable, seeds 1–2 unprofitable) | committed-artifact | root `README.md:3-5`, `CHANGELOG.md`; dated, whole-farm, not bee-specific |
| Remediation claims about apiary reachability in `agent-readiness.md` / `remediation-state.md` | committed-artifact | Current-map docs describe intent and past waves; re-derived from source here, never treated as proof |
| Finding IDs from prior `agent-readiness*/honey-farmer` audits | historical | Used only as a naming cross-reference; status re-derived from source |
| Any dispatcher call, tool success, NAV number, or profitable fixed-seed bee year | **not claimed** (no runtime probe) | No probe authorized; source-only arithmetic cannot prove dispatcher success |

## Gate derivation

A stage was marked fully functional only if all applicable gates passed. None of the 13 stages achieved all seven gates without qualification:

- **Exposed** passed everywhere: one `manage_bees` registration, no placeholder/shadow entry, generated closed schema merged with `COMMON_TOOL_ARG_KEYS` (`tools/registry.ts:380-429,432-441,586-644`).
- **Reachable** failed or was partial at stages 2 and 6: caller-forged siting inputs (HB-06) and a published split gate the handler does not apply (HB-02).
- **Executed** was partial at stage 7: chores mutate and post directly but do not bind capacity (HB-04).
- **Effective** was partial at stages 2, 3, 4, 5, 6, 8, 9, 10, 13 for the reasons in HB-01, HB-05, HB-06, HB-07, HB-08, HB-09, HB-13.
- **Observable/recoverable** was partial at stage 6 (split alert can advertise a rejected action, HB-02); otherwise rejection codes are specific, non-destructive and name enabling tools.
- **Settled/durable** was partial at stages 8, 9, 10, 13 where caller inputs or the fee dock influence graded value (HB-01, HB-13); balanced postings and invariant recomputation were otherwise present.
- **Repeatable/economical** failed at stages 6/11/13 for the split-id collision (HB-03) and was **not verifiable** economically from source alone.

## Cross-checks performed

| Check | Result | Evidence |
|---|---|---|
| Duplicate tool registrations | None | `tools/registry.ts:432-441` throws on duplicate names; `manage_bees` appears once at `:183` |
| Schema parity for handler args | Pass with generated fallback | `input-schema-fallbacks.json` per-tool keys + `COMMON_TOOL_ARG_KEYS:422-571` include `site`, `distanceKm`, `nightMove`, `colonyId`, `quantityKg`, `quantityL`, `moisturePct`, `smokeTaintPct`, `crystallized`, `force` |
| Caller-controlled economics | Found | HB-01 (grade), HB-06 (siting), HB-13 (fee dock); protected paths confirmed at `registry-livestock-sales.ts:156-166,267-281` and `registry-livestock-bees-storage.ts:39-51` |
| Units/integers | Mostly sound | Honey lb lots and integer kg feed enforced (`registry-apiary-harvest.ts:154-160`, `registry-livestock-bees-actions.ts:288-308`); settlement safe-integer guards at `bees.ts:1381-1385,1415-1417` |
| ID uniqueness | Defect found | Split id uses `length + 1` (HB-03); `invariants.ts:815` catches duplicates |
| Phase/horizon | Sound except late split | Harvest evening-only, winter loss day 365 night; no season guard on late splits (HB-02) |
| Tick persistence | Sound | `assertStateInvariants` after every tick (`engine/tick.ts:102-104`), snapshot revalidation (`persistence-formats.md`) |
| Rollback / non-destructive rejection | Sound | Rejections return original state; idempotency cache prevents double-charge (`runner/dispatcher.ts:774-793,838-842`) |
| Unwired helpers/notices | Found | HB-05 (`forageWeatherFactor`), HB-11 (catalog pollination fee) |

## Limitations

- No runtime evidence: every verdict describes what current source can and cannot do, not what a dispatcher run was observed to do.
- Pollinated crops were examined only through `pollinationFactor`/`effectiveHives`/bloom effects on yield and contract liability, per the scope guardrail.
- Livestock, orchard, greenhouse, processing and other animals were not audited except where a colony action depends on them (sprayer notices, field bloom, inventory lots).
- Economic viability is reported separately from technical support and is **Not verifiable** here; seed 3 whole-farm profitability in the committed reference is not evidence of bee-entity profitability.

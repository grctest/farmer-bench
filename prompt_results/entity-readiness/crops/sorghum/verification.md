# Verification record — `sorghum` entity audit

## What was read

- Prompt: `plan-prompt/crops-06-sorghum.md` (full, 94 lines).
- Design map (non-test `lat.md/*.md`): `crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `weather.md`, `land-water.md`, `nutrient-herd-detail.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, plus root `README.md` and `CHANGELOG.md`. Excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.
- Source: direct reads and targeted searches across `src/farmbench/catalog`, `src/farmbench/engine`, `src/farmbench/tools`, `src/farmbench/runner`, and catalog JSON data. Every material claim in the stage documents carries a `file:line` symbol.
- Prior audits were not consulted for status; they were only treated as historical context via the design-map prose that summarizes them.

## What was verified, and by which method

| Method | Result |
|---|---|
| Source reading (`file:line`) | All 13 stages traced: registry → schemas/provider visibility → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants. |
| Source-derived arithmetic | Confirmations: 70,000 seeds/ac accepted; 1,300 GDD / 38 °C ceiling applied; 450¢/bu catalog market base (500 is no-catalog fallback); Jul 5 = day 186 > day 170 final planting → 0.7 void factor; sorghum curve flatter than corn's Ky overlay; 15.5% hardcoded grade vs 18% severe gate. |
| Caller search (`grep -rn`) | `WATER_STRESS_KY`/`waterStressCropIdFor` live call sites; `settledLotPriceCents` call sites (5 outlets); Night storage rot call sites; `MULCH_BONUS_CROPS`, tillage, header scope, invariants call sites; zero-caller helpers F-11. |
| Duplicate registration check | Key crop tools (`plant_field`, `harvest_field`, `sell_spot`, `settle_elevator`, `get_field_status`, `get_crop_guide`, `manage_storage`, `fertilise_field`, `spray_field`) each registered in exactly one file. |
| Dispatcher probe | **Not authorized — not executed.** Runtime behaviour not re-probed. |
| `bun test` / full check chain / live providers | **Not executed**, per prompt §2. |

## Evidence-class ledger

- **source-verified**: every claim in stages 1–13 and findings F-01…F-12; all `file:line` symbols were read from the current tree.
- **committed-artifact**: README/CHANGELOG/remediation notes about published reference profitability flags and prior golden/reference artifacts. These are dated evidence, not proof of today's runtime.
- **historical**: prior audit folders (`agent-readiness*/`, `code-quality*/`, sales/environmental) — not used to establish status.
- **runtime-probed**: none.

## Non-claims (explicit)

- No claim that any dispatcher path succeeds, that a tool call returns `ok`, or that a 365-day run reaches terminal state. A source-only audit can prove a defect or an arithmetic impossibility; it cannot prove runtime success.
- No claim of sorghum crop profitability, nor that sorghum outperforms corn on a hot dry site in a run. The curve difference is source-derived; the economic result is **not verifiable** here.
- Seed 3 was recorded as the persona's fixed seed only to fix parameters; no seed-3 sorghum probe was run and no profitability is inferred from it.
- One-seed or scripted-reference results are not treated as entity evidence.

## Post-task checklist note

- No source, test, catalog, config, or `lat.md/` file was modified. All deliverables are confined to `entity-readiness/crops/sorghum/`; sibling folders were not touched.
- `lat check` was attempted as required by `AGENTS.md`; the tool reported **"Check failed"** with no diagnostic detail, and the `lat` CLI is not present on `PATH` in this environment. Since this audit made no `lat.md/` changes and the prompt forbids modifying `lat.md/`, no corrective edit was made. This result is recorded here rather than suppressed.

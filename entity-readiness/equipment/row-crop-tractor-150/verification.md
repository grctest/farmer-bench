# Verification — `row_crop_tractor_150` audit

## Contract coverage

| Requirement (prompt §) | Covered | Where |
|---|---|---|
| §1 read all non-test `lat.md/*.md` (exclude `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | Yes — the non-test `lat.md` set was read directly (machinery/labor, tool catalog/domains/plumbing/tools, navigation, agent-readiness, remediation-state, code-quality-improvements, catalog domains/loaders/catalog, simulation, scheduler, finance/night, scoring, weather, land-water, core-primitives, state-model, invariants, etc.). Files named in §1 that do not exist as standalone paths (`machinery.md`, `observe.md`, `tick.md`, `equipment-acquisition.md`, `auctions.md`, `fuel.md`, `storage-logistics.md`) have their content in `machinery-labor.md`, `engine-support.md`, `finance*.md`, `crop-operations.md` and the source tree. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. | design intent only |
| Current map files authoritative; `plans/`, `deferred/` not used for status | Yes | no `plans/` or `deferred/` consulted for status |
| §2 persona: fixed seed/ruleset/opening/horizon recorded; source-first; no prior audits for status | Yes — seed 7 (illustrative), `standard`, canonical opening (which already holds a 150-hp tractor at condition 55 / 5800 h), 365 days / 1460 ticks | `README.md`, each stage header |
| §2 no `bun test`, no full check chain, no live providers, no dispatcher probes | Yes — none run; runtime marked `not re-probed` | this file |
| §3 all 12 stages, each with evidence matrix + full trace (tool/schema, registration/availability, handler, engine mutation, scheduler/Night, persisted state/invariants, observation/alert, ledger/NAV, source symbols, evidence class) | Yes | `stage-1-*` .. `stage-12-*` |
| §4 trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine → scheduler/Night → observation → ledger/scoring → invariants` | Yes | stage traces, especially 1/2/5/11/12 |
| §4 callers, rollback, duplicate registrations, schema parity, caller economics, units/integers, ID uniqueness, phase/horizon, tick persistence | Yes | stage traces + `findings-and-fixes.md` |
| §6 one overall verdict + separate technical/economic; ranked findings with exact fix + positive/negative regression | Yes | `README.md`, `findings-and-fixes.md` |
| §5 scope guardrails | Yes — implements, crops, storage and contractors audited only where a 150-hp-tractor action depends on them (stages 2/4/9) | stages 2/4/9 |

## Evidence-label ledger

| Label | Used for | Claims / notes |
|---|---|---|
| `source-verified` | Every material mechanical, schema, registration, handler, ledger, invariant and gate claim | Read from current `src/` files with file:line symbols. |
| `committed-artifact` | Catalog values in `catalog/data/equipment.json`, the published reference baseline and current-map status docs | Dated evidence, not proof of today's runtime. |
| `runtime-probed` | **None** | No dispatcher probe was run (not authorized). No runtime success is asserted anywhere. |
| `historical` | Design intent from `lat.md/` and prior audit existence | Used only to frame intent / naming conventions; never to establish current status. |

Source-derived arithmetic performed (no runtime implication): used mint resale `3,675,000 × 58/100 = 2,131,500¢` vs haircut basis ≈ `1,598,625¢`; lease `157,500 × 12 = 1,890,000¢`; auction hammer `book × condition × hoursFactor × ageFactor × (1 ± 0.10)` with `hoursFactor = 1/(1+hours/4000)` and `ageFactor = max(0.4, 1 − 0.04·floor(hours/1000))`; wear `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` with mud 2.5 / frozen 1.6 / forced 1.5 and cold-season factor 2 vs warm 0.5; breakdown `min(.25, .01 + .15·((100−condition)/100)·min(1,hours/10))` with system cap 0.6; fuel 120¢/L + 15¢/L delivery, bulk 0/2%/5% at 0/500/1000 L, +20¢/L elevator; tank 250 L with 5 L reserve → 245 L usable (~17.5 field hours at 14 L/h); service fee 12,000¢ + 2% of value; lay-up 8,500¢; auction 3% + 15,000¢ transport; relist 7,500¢.

## Gate summary (all 12 stages)

| Gate | Overall source-verified state |
|---|---|
| Exposed | Pass — one registry entry per tractor tool, uniqueness asserted at `tools/registry.ts:431-441`, no placeholders, generated closed schemas admit handler args/aliases (exception: `RC150-012`). |
| Reachable | Partial — no machinery availability predicates; grounded/out-of-service/not-delivered gates live; laid-up tractor wrongly reachable (`RC150-006`); power/capability gate bypassed on generic binding (`RC150-001`). |
| Executed | Pass — handlers mutate synchronously; machinery/finance/scheduler Night systems run in canonical order; work orders bind or pause with actionable reasons. |
| Effective | Partial — wear/fuel/breakdown/repair/auction economics consume persisted truth; planter penalty notice-only (`RC150-004`); 30 kph and 500 km unwired (`RC150-003`, `RC150-005`); contractor wear misattributed (`RC150-008`); leased repair basis degenerate (`RC150-010`). |
| Observable & recoverable | Partial — status exposes condition/hours/fuel/lay-up/auction value; cold-start readout inverted (`RC150-002`); several notices passive with no named enabling tool (`RC150-007`). |
| Settled & durable | Pass — balanced ledger postings, cash recomputed from ledger, NAV includes machinery with 0.75 forced-liquidation haircut, invariant hub on tick + persisted read; used-mint NAV basis caveat (`RC150-009`), cold-exposure write-site caveat (`RC150-013`). |
| Repeatable & economical | Technical partial (runtime not probed); economic **Not verifiable** from source-only. |

## Verification commands and outcomes

- `lat_check`: returned **`Check failed`** with no detail. No `lat.md/**` file, source file, test, catalog, config, or generated artifact was modified by this audit, so any graph-validation failure is pre-existing and outside this task's scope. `lat search` returned `No results found` (semantic index unavailable without an LLM key); `lat locate`/direct reads were used instead, as the prompt permits.
- `bun test`, `bun run check` (full chain), catalog/API/reference scripts, and all live providers: **not run**, per prompt §2.
- Dispatcher probes (including a minimal fixed-seed probe): **not authorized / not run**.
- No file outside `entity-readiness/equipment/row-crop-tractor-150/` was written; sibling folders (`utility-tractor-75`, other entities) were not touched. Prior audit folders were read for format/ID conventions only.

## Final answer

- **Overall:** Partially functional.
- **Technical support:** Partially functional.
- **Economic viability:** Not verifiable (source-only; no tractor-specific runtime or profitability evidence).
- **Findings:** 0 Critical, 3 High, 8 Medium, 3 Low.
- **Top findings:** `RC150-001` (power/capability binding bypass), `RC150-002` (inverted cold-start readout), `RC150-003` (30 kph unwired), `RC150-004` (planter penalty notice-only), `RC150-009` (used-mint NAV basis).

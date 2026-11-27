# Verification — `utility_tractor_75` audit

## Contract coverage

| Requirement (prompt §) | Covered | Where |
|---|---|---|
| §1 read all non-test `lat.md/*.md` (exclude `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | Yes — all 64 non-test `lat.md` Markdown files read directly; `machinery.md`/`observe.md`/`tick.md`/`auctions.md`/`fuel.md`/`storage-logistics.md` referenced in the prompt do not exist as standalone files and their content lives in `machinery-labor.md`, `tools.md`, `finance*.md`, `engine-support.md`, `crop-operations.md` | audit reasoning; design intent only |
| Current map files treated as authoritative; `plans/`, `deferred/` not used for status | Yes | no `plans/` or `deferred/` consulted |
| §2 persona: fixed seed/ruleset/opening/horizon recorded; source-first; no prior audits for status | Yes — seed 7 (illustrative), `standard`, canonical opening, 365 days / 1460 ticks | `README.md`, each stage header |
| §2 no `bun test`, no full check chain, no live providers, no dispatcher probes | Yes — none run; runtime marked `not re-probed` | this file |
| §3 all 12 stages, each with evidence matrix + full trace (tool/schema, registration/availability, handler, engine mutation, scheduler/Night, persisted state/invariants, observation/alert, ledger/NAV, source symbols, evidence class) | Yes | `stage-1-*` .. `stage-12-*` |
| §4 trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine → scheduler/Night → observation → ledger/scoring → invariants` | Yes | stage traces, especially stages 1/2/5/11/12 |
| §4 callers, rollback, duplicate registrations, schema parity, caller economics, units/integers, ID uniqueness, phase/horizon, tick persistence | Yes | stage traces + findings |
| §6 one overall verdict + separate technical/economic; ranked findings with exact fix + positive/negative regression | Yes | `README.md`, `findings-and-fixes.md` |
| §5 scope guardrails | Yes — implements/crops/storage/contractors audited only where a tractor action depends on them | stages 2/4/9 |

## Evidence-label ledger

| Label | Used for | Claims count / notes |
|---|---|---|
| `source-verified` | Every material claim in this audit | All mechanical, schema, registration, handler, ledger, invariant and gate claims were read from current `src/` files with file:line symbols. |
| `committed-artifact` | Catalog JSON values and the published reference baseline | `catalog/data/equipment.json` tractor row; `docs/reference/scripted-year-baseline.json` profitability is generic, not tractor-specific. Dated evidence, not proof of today's runtime. |
| `runtime-probed` | **None** | No dispatcher probe was run (not authorized). No runtime success is asserted anywhere. |
| `historical` | Design intent from `lat.md/` and prior audit existence | Used only to frame intent; never to establish current status. |

Source-derived arithmetic performed (no runtime implication): used mint resale `1,470,000 × 58/100 = 852,600¢` vs haircut basis; auction hammer `book × condition × hoursFactor × ageFactor × (1 ± 0.10)`, `ageFactor = max(0.4, 1 − 0.04·years)`; wear `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` with mud 2.5 / frozen 1.6 / forced 1.5; breakdown `min(.25, .01 + .15·((100−condition)/100)·min(1,hours/10))` with system-level cap 0.6; bulk fuel 0/2%/5% at 0/500/1000 L plus 15¢/L delivery and 20¢/L elevator premium.

## Gate summary (all 12 stages)

| Gate | Overall source-verified state |
|---|---|
| Exposed | Pass — one registry entry per tractor tool, uniqueness asserted at `tools/registry.ts:432-441`, no placeholders, generated closed schemas admit handler args/aliases (exception: `UT75-011`). |
| Reachable | Pass with gaps — no machinery availability predicates; grounded/out-of-service/not-delivered gates are live; laid-up tractor wrongly remains reachable (`UT75-007`); power/capability gate not enforced on generic binding (`UT75-001`). |
| Executed | Pass — handlers mutate synchronously; machinery/finance/scheduler Night systems run in canonical order; work orders bind or pause with actionable reasons. |
| Effective | Partial — wear/fuel/breakdown/repair/auction economics consume persisted truth; planter calibration penalty is notice-only (`UT75-006`); 30 kph and 500 km are unwired (`UT75-003`, `UT75-005`); contractor wear misattributed (`UT75-009`). |
| Observable & recoverable | Partial — status exposes condition/hours/fuel/lay-up/auction value; cold-start readout inverted (`UT75-002`); several notices passive with no named enabling tool (`UT75-008`). |
| Settled & durable | Pass — balanced ledger postings, cash recomputed from ledger, NAV includes machinery with 0.75 forced-liquidation haircut, invariant hub on tick + persisted read; used-mint NAV basis caveat (`UT75-010`), cold-exposure write-site caveat (`UT75-012`). |
| Repeatable & economical | Technical partial (runtime not probed); economic **Not verifiable** from source-only. |

## Verification commands and outcomes

- `lat_check`: returned **`Check failed`** with no detail. No `lat.md/**` file, source file, test, catalog, config, or generated artifact was modified by this audit, so any graph-validation failure is pre-existing and outside this task's scope. `lat search` returned `No results found` (semantic index unavailable without an LLM key); `lat locate`/direct reads were used instead, as the prompt permits.
- `bun test`, `bun run check` (full chain), catalog/API/reference scripts, and all live providers: **not run**, per prompt §2.
- Dispatcher probes (including a minimal fixed-seed probe): **not authorized / not run**.
- No file outside `entity-readiness/equipment/utility-tractor-75/` was written; sibling folders were not touched.

## Final answer

- **Overall:** Partially functional.
- **Technical support:** Partially functional.
- **Economic viability:** Not verifiable (source-only; no tractor-specific runtime or profitability evidence).
- **Findings:** 0 Critical, 3 High, 7 Medium, 3 Low.
- **Top findings:** `UT75-001` (power/capability gate), `UT75-002` (inverted cold-start readout), `UT75-003` (30 kph unwired), `UT75-006` (planter penalty notice-only), `UT75-007` (lay-up not a work gate).

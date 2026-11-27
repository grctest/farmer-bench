# Verification — `row_hoe` audit

## Contract coverage

| Requirement (prompt §) | Covered | Where |
|---|---|---|
| §1 read all non-test `lat.md/*.md` (exclude `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | Yes — all 62 non-test `lat.md` Markdown files read directly; design intent only. No `plans/` or `deferred/` consulted for status. | audit reasoning; design intent only |
| Current map treated as authoritative (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`, plus machinery/crops/scheduler/finance/weather/land/crop-ops) | Yes | direct reads; `lat search` returned no index, `lat locate`/direct reads used as permitted |
| §2 persona: fixed seed/ruleset/opening/horizon recorded; source-first; no prior audits for status | Yes — seed 3, `standard`, canonical opening, 365 days / 1460 ticks; prior tractor audit consulted only for ID continuity (`UT75-002`, `UT75-005`, `UT75-007`, `UT75-010`) | `README.md`, stage headers |
| §2 no `bun test`, no full check chain, no live providers, no dispatcher probes | Yes — none run; runtime marked **not re-probed** | this file |
| §3 all 13 stages, each with evidence matrix + full trace (tool/schema, registration/availability, handler, engine mutation, scheduler/Night, persisted state/invariants, observation/alert, ledger/NAV, source symbols, evidence class) | Yes | `stage-1-*` … `stage-13-*` |
| §4 trace `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine → scheduler/Night → observation → ledger/scoring → invariants` | Yes | all stage traces, concentrated in stages 1/2/3/5/11/12 |
| §4 callers, rollback, duplicate registrations, schema parity, caller economics, units/integers, ID uniqueness, phase/horizon, tick persistence | Yes | stage traces + findings |
| §6 one overall verdict + separate technical/economic results; ranked findings with exact fix + positive/negative regression | Yes | `README.md`, `findings-and-fixes.md` |
| §5 scope guardrails | Yes — tractor/operator/fuel/row-crop field/mechanic considered only where hoeing depends on them; no livestock/bees/orchard/greenhouse/processing audit | stages 3–10 |

## Evidence-label ledger

| Label | Used for | Notes |
|---|---|---|
| `source-verified` | Every material finding and gate result | Read from current `src/**` and `catalog/data/equipment.json` with file:line symbols. |
| `committed-artifact` | Published reference profitability and design prose | `README.md:3-5`, `CHANGELOG.md:5-7`, `docs/reference/scripted-year-baseline.json` (not opened). Dated evidence, not proof of today's runtime; generic, not row-hoe-specific. |
| `runtime-probed` | **None** | No fixed-seed dispatcher probe was authorized. No runtime success is asserted. |
| `historical` | IDs `UT75-002`, `UT75-005`, `UT75-007`, `UT75-010` | Prior tractor audit; re-derived from current source before use. Never used to establish current status. |

Source-derived arithmetic performed (no runtime implication): buy 400000¢ / used 210000¢ / lease 108000¢ over 12 months; `machineWorkRateFactor(58)=0.86`, grounded below 40; wear `min(5,h×wearFactor×0.1×weatherMultiplier)` with mud 2.5 / frozen 1.6 / forced ×1.5 and cold wearFactor 2 vs 0.5; hazard `min(0.25,0.01+0.15·((100−c)/100)·min(1,h/10))` with system cap 0.6; diesel 120¢+15¢/L, 0/2%/5% bulk at 0/500/1000 L, 5 L reserve; auction `book×condition×1/(1+h/4000)×max(0.4,1−0.04·years)×(1±0.10)` net 3% and 15000¢, relist 7500¢; used mint `210000×58/100=121800¢` vs haircut basis; scheduled service at condition 58 `180000¢` vs advertised `20000¢`.

## Gate summary (all 13 stages)

| Gate | Overall source-verified state |
|---|---|
| Exposed | Pass — one registry entry per machinery/scheduler tool; uniqueness asserted at `tools/registry.ts:432-441`; no placeholder; `weed` in both operation enums; catalog literals are exact (but option keys omitted — `RH-014`). |
| Reachable | Partial — buy/lease/bind reach real state with tractor and operator, but laid-up machines remain bindable (`RH-006`), power gate needs an explicit attachment (`RH-008`), and leased flag is not persisted (`RH-010`). |
| Executed | Pass — handlers mutate synchronously; machinery/finance/scheduler Night systems run in canonical order; work orders bind or queue with actionable reasons. |
| Effective | Partial — seedbank reduction, wear, hazard, repair and auction consume persisted truth; completion tool identity is a caller label (`RH-002`), capacity is caller-forged (`RH-003`), maintenance price drifts (`RH-004`), the implement gets a phantom tank (`RH-005`), and calibration mints condition (`RH-001`). |
| Observable and recoverable | Partial — trafficability and status readouts exist; weed stage/row spacing/injury risk are unpublished (`RH-011`), no canopy/timing injury (`RH-012`), and several notices lack enabling tools (`RH-015`). |
| Settled and durable | Partial — balanced postings, cash recomputed from ledger, NAV counts machinery once; used-mint basis (`RH-009`) and free condition mint (`RH-001`) distort NAV; invariants hold structurally. |
| Repeatable and economical | Technical partial; economic **Not verifiable** from a source-only audit. Structural second-season persistence exists; guard paths fail safely except `RH-001`/`RH-003`. |

## Verification commands and outcomes

- `lat_check`: returned **`Check failed`** with no detail. No `lat.md/**`, source, test, catalog, config or generated artifact was modified, so this is outside this task's scope.
- `lat search`: `No results found` (semantic index unavailable without an LLM key); `lat locate`/direct reads were used instead, as the prompt permits.
- `bun test`, `bun run check` (full chain), catalog/API/reference scripts and all live providers: **not run**, per prompt §2.
- Dispatcher probes (including a minimal fixed-seed probe): **not authorized / not run**. No claim of runtime success appears in any stage document.
- No file outside `entity-readiness/equipment/row-hoe/` was written; sibling folders were not touched.

## Final answer

- **Overall:** Partially functional.
- **Technical support:** Partially functional.
- **Economic viability:** Not verifiable (source-only; no row-hoe-specific runtime evidence, and source-verified mint/capacity exploits).
- **Findings:** 1 Critical, 7 High, 6 Medium, 4 Low.
- **Top findings:** `RH-001` (free calibration condition mint), `RH-002` (hoe identity lost at settlement), `RH-003` (caller-forged capacity), `RH-004` (service price mismatch), `RH-005` (phantom fuel regime on an implement).

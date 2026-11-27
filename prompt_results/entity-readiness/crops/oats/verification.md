# Verification — Oats entity audit

## Method

1. Read the full prompt (`plan-prompt/crops-05-oats.md`) and all non-test design docs: root `README.md`, `CHANGELOG.md`, and every `lat.md/*.md` except `lat.md/tests/**` and `lat.md/.cache/**`. Used `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the current implementation map; `plans/` and `deferred/` were not used for status.
2. Attempted `lat search` and `lat locate` for grounding; both returned no results in this environment, so per prompt §2 I used direct reads of `lat.md/` and `src/`.
3. **Source-first:** formed all current findings from `src/` before consulting any prior audit. Prior audits were used only as a current-map cross-check (§1), not as evidence of present behavior.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper in prompt §4.
5. Checked duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon, and tick persistence.
6. Applied all seven gates to each of the 13 stages; recorded evidence matrices and full traces in the stage documents.

## Evidence classes used

| Class | Meaning | Used here |
|---|---|---|
| `source-verified` | Claim re-derived from current `src/` at the cited `file:line` | Yes — all findings and all stage rows |
| `committed-artifact` | Dated committed evidence (catalog JSON, published reference, design doc) not proof of today's runtime | Yes — catalog values and doc maps |
| `runtime-probed` | Successful/failed public dispatcher call observed in this audit | **No** — not authorized |
| `historical` | Prior audit/report statement | Used only as labeled cross-reference, never for status |

Source-derived arithmetic was used only to establish capability or impossibility (e.g. 2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb = 1,240,000 seeds/ac; `predictedFloweringDayFor` uses the 1100 maturity GDD). It was **not** used to claim runtime success.

## Explicit non-probes

Per prompt §2/§4 and the operator instruction, the following were **not** executed:

- `bun test` and the full `check` chain.
- Any fixed-seed public-dispatcher probe (`createRun` → `createSession` → `invokeTool`), including a "minimal" one.
- Live model providers or `farmbench run --driver ai`.

Consequence: **runtime behavior is not re-probed**. `README.md`'s published reference (seed 3 profitable, seeds 1–2 unprofitable) is a `committed-artifact`, whole-farm result and does not establish `oats` profitability or a fault-free 365-day oats-only season. Economic viability is reported as **Not verifiable**, separate from technical support.

## Gate roll-up (all 13 stages)

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/catalog | Partial | Pass | Pass | Fail | Partial | N/A | Pass |
| 2 Site/soil | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 3 Nutrition | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 4 Weather | Pass | Pass | Pass | Partial | Partial | Pass | Pass |
| 5 Management | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 6 Planting calendar | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 7 Growth/monitoring | Pass | Pass | Pass | Partial | Partial | Pass | Pass |
| 8 Harvest timing | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 9 Harvest/grading | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 10 Sale economics | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 11 Storage/spoilage | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 12 Unsellable output | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 13 Profit/invariants | Pass | Pass | Pass | Partial | Pass | Pass | Partial/Not verifiable |

No stage is fully functional under all seven gates. No stage is wholly non-functional: the core oats life cycle has live source paths from catalog through harvest, sale, Night storage and NAV.

## Key unit / trust-boundary checks

| Check | Result | Evidence |
|---|---|---|
| Seed rate unit is bu/ac, not seeds/ac | Pass | `crops/oats.json:33-38`; `crop-completion.ts:460-478` requires `seedUnit === seedRate.unit` |
| 32 lb/bu bushel weight, not 56/60 default | Pass | `core/units.ts:33`; `seed-populations.ts:87,198`; `crop-quality.ts:864-883` |
| Population band conversion at planting | **Fail** | `registry-work-order-planting.ts:648-654` (OAT-06) |
| GDD Celsius; °F scales ×1.8 never ±32 | Pass | `core/units.ts:171-181`; `catalog/crops.ts:54-84` |
| Integer bushel lots | Pass | `harvest.ts:434-459` |
| No caller price at settlement | Pass | `market-sale-paths.ts:108-182`; `manure.ts:89` |
| Duplicate tool registrations | Pass | `tools/registry.ts:432-441` throws on duplicates; no duplicate oats-relevant entries found |
| Exported vs dispatch schema parity | Pass (source-verified) | `tools/registry.ts:392-428,586-645`; `runner/tool-validation.ts:39-71`; `dry_run` declared in both paths |
| Ledger cash == finance cash each tick | Pass | `state/invariants.ts:699`; `tick.ts:102-104` |
| Lot id uniqueness / quantity safety | Pass | `state/invariants.ts:807,967-975` |
| Single-writer combine loss | Pass | `harvest.ts:16-31`; `machinery-system.ts:736` |
| Severe-moisture rejection non-destructive | Pass | `markets-tool-sell-spot.ts:304-326` |

## Verdict rationale

- **Overall: Partially functional.** Enough of the oats loop is source-wired to be a real simulation path, but multiple advertised oats-specific mechanics are catalog labels or unwired helpers (OAT-01, 02, 03, 04, 05, 08, 09), so a full seven-gate pass is not supportable.
- **Technical support: Partially functional.** Core biology, harvest, settlement and invariants are live; the failures are discovery, flag wiring, unit conversion and helper reachability, not a total loop blocker.
- **Economic viability: Not verifiable.** No authorized fixed-seed 365-day oats-only run and no two-season rotation run; neither the scripted reference nor one seed can prove this entity profitable.

## Deliverables

- `README.md` — index, persona/scope, verdicts, finding counts.
- `stage-01-…` through `stage-13-…` — one document per §3 stage, each with an evidence matrix and the complete tool→registry→handler→engine→scheduler/Night→observation→ledger/NAV→invariants trace with `file:line` symbols and evidence class.
- `findings-and-fixes.md` — 16 ranked findings, each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — this file.

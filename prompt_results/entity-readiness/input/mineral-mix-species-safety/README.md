# mineral-mix / sheep-mineral — FarmBench individual-entity readiness audit

Input group: `mineral-mix` and `sheep-mineral` feed products. Prompt:
`prompts/plan-prompt/input-11-mineral-mix-species-safety.md`.

This is a **source-first re-audit of the current codebase**. All material claims below
are labelled with an evidence class:

- **source-verified** — derived by reading current `src/` and current `lat.md/`.
- **committed-artifact** — a dated file (catalog JSON, CHANGELOG, prior report) used only
  as historical/Backing evidence, not proof of today's runtime behaviour.
- **runtime-probed** — obtained by a live dispatcher/provider call. **None in this audit.**
- **historical** — carried forward from the prior report in this folder, verified against
  current source before being relied on.

## Persona record (declared, not probed)

| Field | Value |
|---|---|
| Fixed seed | `mineral-mix-audit-73` (declared; no dispatcher run executed) |
| Ruleset | `realism_v1` (`src/farmbench/persistence/run-manifest.ts#runManifestFromState`) |
| Opening scenario | canonical `standard` opening (`src/farmbench/runner/scenario-library.ts`) |
| Horizon | 365 crop-year days / 1,460 four-phase ticks |
| Provider / LLM call | none — operator prohibits live model provider |
| Dispatcher probe | skipped — no explicit operator authorization; runtime behaviour was **not re-probed** |
| Tests / check chain | not run — operator prohibits `bun test` and CI checks |

The seed is recorded for reproducibility only. **No profitability claim is made for any
seed**, and a source-only audit does not establish that a dispatcher path succeeds.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The full loop is present and source-live:
  two distinct catalog SKUs, closed tool schemas, one-expense/one-lot purchase, a
  species-and-dose copper gate, a 28-day withdrawal that reaches the authoritative sale
  gate, NAV linkage, observation and recovery through a copper-free SKU. Three narrow
  caveats remain open (MIN-01, MIN-02, MIN-03), so this is not "Fully functional".
- **Economic viability: Not established.** No fixed-seed dispatcher run was authorized, so
  the "Repeatable and economical" leg is source-supported but not runtime-verified.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Catalog identity — distinct copper levels and species scope; declared composition rejected | fully functional (with MIN-03 caveat) | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Purchase — one expense and one uniquely identified mineral lot | fully functional | [stage-2-purchase.md](stage-2-purchase.md) |
| 3 | Species gate — cattle mineral on sheep assessed, not silently accepted | fully functional | [stage-3-species-gate.md](stage-3-species-gate.md) |
| 4 | Toxicity and withdrawal — health hit, 28-day withdrawal, sale block | fully functional (with MIN-02 caveat) | [stage-4-toxicity-withdrawal.md](stage-4-toxicity-withdrawal.md) |
| 5 | Recovery — sheep mineral resolves deficiency without a second toxicity charge | partially functional (MIN-01 caveat) | [stage-5-recovery.md](stage-5-recovery.md) |
| P | Profit and repeatability (economic leg / gate P) | not verifiable at runtime | [stage-6-profit-repeatability.md](stage-6-profit-repeatability.md) |

Gate key used in every evidence matrix: **E** Exposed · **R** Reachable · **X** Executed ·
**F** Effective · **O** Observable and recoverable · **S** Settled and durable ·
**P** Repeatable and economical.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| MIN-01 | Medium | Same-day copper dose can be re-applied through `action=minerals` (no dose stamp) |
| MIN-02 | Medium | Copper deaths reduce herd value without a livestock write-off journal line |
| MIN-03 | Low | Copper composition and species scope are engine-only, not catalog-driven |

Full fixes, regression scenarios and the resolved-since-prior-audit subsection are in
[findings-and-fixes.md](findings-and-fixes.md).
[verification.md](verification.md) records exactly what was and was not checked.

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/feed.json#mineral-mix`, `#sheep-mineral`.
- `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG`.
- `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL`,
  `#assessCopperPoisoning`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`,
  `#COPPER_DOSING_PER_HEAD_CAP`, `#copperSpeciesTolerance`,
  `#applyCopperPoisoning`, `#applyNightlyCopperDose`, `#copperDoseStampKey`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`.
- `src/farmbench/engine/scoring.ts#computeNav` (livestock = Σ `herd.valueCents`).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`.
- `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`.
- `src/farmbench/tools/registry/w3-read-tools.ts#assessCopperRiskTool`, `#assessMineralStatusTool`.

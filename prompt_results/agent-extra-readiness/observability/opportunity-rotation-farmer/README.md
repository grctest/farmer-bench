# The opportunity-rotation farmer

Audit of FarmBench for the narrow observability lens: **do profit opportunities rotate to newly active domains across a pivot season, through the public tool surface, and is that rotation live, observable and correct?**

- Prompt source: `prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md`
- Re-derived: 2026-12-29 against the current `src/` and `lat.md/` tree.
- Evidence classes used throughout: `source-verified`, `runtime-probed (seed 1)`, `test-verified`, `doc-claim`.

## Overall verdict

**IMPLEMENTED AND VERIFIED (2026-12-31) — all seven audit findings are fixed and pinned by tests.**

Re-verified against the current `src/` tree: the bounded observation slice now reserves one slot per
active enterprise domain (`activeDomainLeverIds`), the default prompt keeps a three-entry opportunity
digest plus `get_profit_levers` (now in the information-domain tool list), the observation publishes
`opportunityCount`/`opportunitiesDropped` with a truncation alert, availability mirrors the handler
preflight and explains `reason`/`enablingTool`, the relevance scorer and `activeDomains` share one
predicate set (`enterpriseSeams`), rotation is covered by dispatcher-level tests, and the scripted
reference-year runner records a per-day `opportunityRotation` summary. The seed-1 energy pivot is
reachable through the published zero-capital lease path. The only remaining limitation is a balance
fact, not a wiring defect: the aquaculture pond needs 16,000,000 cents of capital for the 40-acre
seed field, so seed 1 cannot demonstrate a pond build without asset sales.

See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and the
"Implementation verification" section of [verification.md](verification.md).

**As audited on 2026-12-29 (original evidence, kept for the record):**

**PARTIAL — opportunity rotation is live and real, but not guaranteed, not fully observable, and not evidenced at year scale.**

- A newly active domain can add a lever (apiary → `manage_bees`; `record_ancillary_income` → `custom_work`; `buy_land` → `sell_structure`), and the observation slice does change after the action.
- However, the documented guarantee "newly active domains rotate into view / no lever is permanently starved" is **not met**: the 8-slot slice is filled by descending relevance with catalog-index tie-break, so a new 25-relevance domain at the tail of the catalog (for example `aquaculture` → `pond`, or `custom_work` once earlier 25-relevance levers exist) is starved from the observation even though `domains` reports the domain active.
- The only full lever view (`get_profit_levers`) is not in the text prompt's 200-name priority slice, and the default 12k-char prompt build trims the entire `opportunities` section to `[]`.
- The committed seed-1 reference artifact has no opportunity/rotation evidence; no test asserts rotation over time or for 25-relevance tail domains.

## Report contents

- [verification.md](verification.md) — method, anchors, probes, limitations
- [01-tool-exposure.md](01-tool-exposure.md) — is `get_observation` registered, routed and callable?
- [02-opportunity-source.md](02-opportunity-source.md) — `visibleProfitOpportunities` construction and ordering
- [03-active-domain-trigger.md](03-active-domain-trigger.md) — do newly active domains generate new opportunities?
- [04-slice-selection.md](04-slice-selection.md) — fixed leading slice or real rotation?
- [05-count-reconciliation.md](05-count-reconciliation.md) — doc "eight" vs source and observed counts
- [06-action.md](06-action.md) — can the agent act on a newly surfaced lever and settle it?
- [07-feedback.md](07-feedback.md) — does the feed update after acting?
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — year-scale evidence vs cosmetic mechanic
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes

## Key evidence at a glance

| Check | Result |
|---|---|
| `get_observation` registered and callable (`seed 1`) | pass (`runtime-probed (seed 1)`) |
| `get_profit_levers` registered and callable (`seed 1`) | pass (`runtime-probed (seed 1)`); 42 visible levers, 63 catalog rows |
| Observation slice size | 8, matching `MAX_OBSERVED_OPPORTUNITIES` and doc "eight" |
| Rotation after `manage_bees action=establish` | pass — `bees` enters the slice |
| Rotation after `record_ancillary_income` | pass — `custom_work` enters the slice (single activation) |
| Rotation for aquaculture in a pivot state | **fail** — `domains` includes `aquaculture`, slice omits `pond` |
| Text-prompt observability (default 12k budget) | **fail** — `opportunities` trimmed to `[]`, `get_profit_levers` absent |
| 365-day fixed-seed rotation evidence | **missing** — reference artifact records no opportunity data |
| Opportunity unit tests | 6/6 pass (`test-verified`); no test for tail-domain rotation |

## Method

Probes were run from temporary scripts under `/tmp/opp-probe` with `bun` (not committed) against the shipped engine:

- create a fixed-seed run (`createRun({ seed: '1' })`), open a dispatcher session (`createSession`)
- call `get_observation` / `get_profit_levers` through `invokeTool`
- activate domains through public tools (`manage_bees`, `record_ancillary_income`, `buy_land`, `convert_field_to_energy`) and compare the observation before/after
- build one synthetic pivot state (apiary + aquaculture + diversified + ancillary + postharvest + risk) to test whether newly active tail levers reach the 8-slot slice

No `src/`, `tests/`, catalog, config or `lat.md/` file was modified; the report folder is the only change.


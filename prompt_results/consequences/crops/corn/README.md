# Consequence audit — corn (`corn`)

Scope: `corn` and its direct aliases/comparisons (`corn_early`, `soybean` rotation legacy). Audit of neglected, delayed, mistimed, unharvested and mis-stored corn. Deliverables follow the shared consequence contract in `prompts/consequences/README.md` and `prompts/consequences/crops/01-corn.md`.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Realism variant | `realism_v1` where microclimate / frost-pocket seams matter |
| Runtime probing | **Not re-probed.** No dispatcher probe, no tests, no lint/typecheck/`lat check`, no provider. The operator grant for a fixed-seed probe was not exercised. |

Evidence classes used: **source-verified** (code read in `src/`), **committed-artifact** (catalog JSON / source register), **runtime-probed** (none in this audit), **historical** (prior audits; not consulted as status proof).

## Overall verdict

**Partially functional.**

- Technical support: the core failure chain (late planting → frost/stand loss → quality loss → graded lot → storage decay → refused/discounted sale → ledger/NAV) is wired through live callers for corn. One required persistence link is missing: there is no unharvested carry-over marker for corn, so a never-harvested corn year leaves a stand that blocks replanting but writes no next-season field-history penalty/horizon marker.
- Economic result: corn is a priced catalog crop (`220 bu/ac` ceiling at `460¢/bu`, `src/farmbench/catalog/data/crops/corn.json`) sellable in the default 365-day horizon; no full budget was computed. No economic impossibility was found.

## Coverage caveats

- No prior `prompt_results/` audit was read, so the "Resolved since prior audit" subsection is empty by design (`findings-and-fixes.md`).
- `lat.md` evidence was read once this session (`crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `state-model.md`) plus the shared `prompts/consequences/README.md`. `lat.md/web-client.md`, `lat.md/operator-dashboard.md` and the livestock docs were not re-read because they are orthogonal to crop consequence settlement.
- The full 730-day and multi-seed matrix is source-derived only; it was not executed.

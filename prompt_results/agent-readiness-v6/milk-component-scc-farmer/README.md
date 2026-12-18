# The milk-component and SCC farmer — agent-readiness v6 audit

Scenario prompt: `prompts/scenario-prompts/71-milk-component-scc-farmer.md`
Audit root: `prompt_results/agent-readiness-v6/milk-component-scc-farmer/`
Mode: **source-only**. Operator constraints honoured: no tests or check chain, no live
model provider, no fixed-seed public-dispatcher probe, no source/test/catalog/config/
`lat.md` modification. Every material claim is labelled **source-verified**,
**committed-artifact**, **historical** or **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Every public action in the persona's
  narrow tree is registered, phase-gated, reachable and has a live handler:
  `get_herd_status`, `manage_dairy action=get_dairy_status|bind_tank|cool_tank|
  service_cooler|treat_mastitis`, `schedule_health_programme kind=scc`,
  `run_herd_diagnostic kind=scc`, `manage_livestock action=collect|dry_off`,
  `sell_product product=milk` and the Night dairy tick all have current source
  callers (`source-verified`). Component derivation, SCC discount, tank physics and
  lot-lineage pricing are persisted-state authorities, not caller labels. But several
  advertised gates disagree with settlement: the graded warm-tank dump and spoilage
  haircuts are unreachable on the sale path, the SCC block (400k) disagrees with the
  calibrated reject (750k), the 1.25 processor payable ceiling is not applied at
  settlement, and a withdrawal on any dairy herd blocks every milk lot. No stage can
  be called fully functional because no 365-day run was executed.
- **Economic result: Not established (and doubtful).** No milk-quality-specific
  fixed-seed margin exists. The only committed 365-day reference is a mixed scripted
  farm and is unprofitable on all three published seeds (`committed-artifact`:
  `lat.md/validity-evidence.md#Baselines`: −23,045,970 / −27,508,202 / −16,597,981
  cents). A 2.27× conflict between the catalog milk quote and the calibrated Class III
  base (`source-verified`, arithmetic) makes the persona's profitability ambiguous
  rather than proven. Neither generic reference profitability nor one seed establishes
  persona profitability.

## Persona configuration (declared, not executed)

| Knob | Value | Basis |
| --- | --- | --- |
| Seed | `1` (declared example; no run performed) | prompt §2 |
| Ruleset | `realism_v1` | source-fixed: `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233) |
| Livestock detail | `individual` (not `herd`/`cohort`) | source-fixed default: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` (line 139) |
| Opening scenario | standard 365-day farm; buy a dairy herd, parlor, tank | `lat.md/livestock.md#Dairy and processing`; `dairyBootstrapPath` |
| Horizon | 365 days / 1,460 ticks / 4 phases per day | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, `#PHASES_PER_DAY` |
| Strategy | components, SCC gates, cold chain; no genetics/ration/processing optimization | prompt §2, §5 |

Runtime behaviour was **not re-probed**; every verdict below is derived from current
source and committed design docs.

## Stage verdicts

| # | Stage | Verdict | Headline |
| --- | --- | --- | --- |
| 1 | Orientation | Partially functional | Lactation, SCC, components, tank temp, cooler and withdrawal are visible; `get_herd_status` `dumpShare` and multi-herd tank labels disagree with the sale gate |
| 2 | Lactation | Partially functional | Wood curve, missed-milking, nightly dry-off at 245 are live; manual `dry_off` sets 305 and silently drops held milk |
| 3 | Components | Partially functional | Derivation and pricing are live and persisted; catalog base price conflicts with Class III (2.27×) and the 1.25 ceiling is not applied at settlement |
| 4 | SCC | Partially functional | Diagnostic mutates herd SCC and posts withdrawal; caller skill is ignored; 400k live block disagrees with 750k calibrated reject |
| 5 | Cold chain | Partially functional | Tank physics, notices, paid recovery and nightly full-dump loss are live; graded dump/spoilage haircuts unreachable on sale; capacity is a soft, unbounded gate |
| 6 | Sale | Partially functional | One shared gate, engine quote and once-only posting; withdrawal is herd-wide not lot-scoped, raw-milk sale can vanish, fractional pounds rejected |
| 7 | Profit | Not verifiable (technically supported) | No persona margin; committed mixed reference unprofitable; price authority conflict blocks a trustworthy economic claim |

## Deliverables

- `01-orientation.md` … `07-profit.md` — one document per prompt §3 stage, with an
  evidence matrix and the complete tool → handler → engine → Night → observation →
  ledger/scoring → invariants trace.
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive and
  negative regression scenarios, and the **Resolved since prior audit** subsection.
- `verification.md` — claim ledger, evidence classes, what was deliberately not done.

## Method and limits

- Read all non-test `lat.md/*.md` design docs (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md` first; treated
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the
  implementation map. `plans/` and `deferred/` were not read.
- Formed current findings from `TOOL_REGISTRY` outward before consulting the prior
  audit at `prompt_results/agent-sales-readiness-v2/18-milk-components-scc-farmer/`
  (used only as a historical lead for finding IDs and probes).
- Committed artifacts are dated evidence, not proof that today's source behaves
  identically; all current findings were re-derived from `src/farmbench`.

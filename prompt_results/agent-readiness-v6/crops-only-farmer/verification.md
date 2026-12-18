# Verification and method

## What was done

Source-first audit of FarmBench for the strictly crops-only farmer persona, as
specified by `prompts/scenario-prompts/03-crops-only-farmer.md`.

- Read the design docs first: the non-test Markdown under `lat.md/` named by the
  prompt (crops, crop-operations, scheduler, tool-catalog, tool-plumbing,
  tool-domains, runner-scripts, validity, compliance-trade), plus `README.md`.
  `plans/` and `deferred/` were not read.
- Re-derived behaviour from current source: `TOOL_REGISTRY`,
  `availableToolsForState`, `exportToolSchemas`, required-alternative schemas,
  dispatcher validation/classification, work-order creation/advance/completion,
  scheduler dispatch and zone commits, crop completion (whole-field and zoned),
  harvest intake, storage, marketing, scoring and invariants.
- Recorded the persona knobs (seed, ruleset, opening scenario, horizon) in
  [stage-7-profit.md](stage-7-profit.md#persona-run-record) and the README.

## Missing instruction file

The task named `/tmp/opencode/audit-run-instructions.md`, but that file does not
exist on disk (searched `/tmp/opencode` and the workspace). The scenario prompt
`prompts/scenario-prompts/03-crops-only-farmer.md` carries the full instruction
set (design docs, persona, loop, code checks, guardrails, deliverables), so this
audit follows that document directly.

## Evidence classes used

| Label | Meaning in this report |
| --- | --- |
| **source-verified** | Read from current source in this workspace; the symbol is named. |
| **committed-artifact** | Read from a committed data/reference file (`docs/reference/scripted-year-baseline.json`); dated evidence, not proof today's source behaves identically. |
| **runtime-probed** | None. No dispatcher probe, test run or model provider was used. |
| **historical** | Only the "Current implementation notes" leads in the scenario prompt and the archived partial under `/tmp/opencode/partial-v6-reports/`, used as leads and re-derived from source before being repeated. |

## What was not done

Per the prompt's constraints:

- No `bun test`, no full check chain, no live model provider.
- No public-dispatcher probe (no operator authorisation was present), so every
  runtime behaviour is marked not re-probed.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Historical lead mapping

The partial under `/tmp/opencode/partial-v6-reports/crops-only-farmer/` used
`CRO-*` ids, as did the "Current implementation notes" in the prompt (from a
different revision). This report re-derived each claim and renumbered them
`COF-*`:

| Lead | Status in this report |
| --- | --- |
| No fixed-seed crops-only margin / reference year unprofitable | Confirmed as [COF-01](findings-and-fixes.md#cof-01). |
| `sell_spot` lien guard settles a different lot | Confirmed as [COF-02](findings-and-fixes.md#cof-02). |
| Zoned plant/harvest settlement is a reduced re-implementation | Confirmed and broadened to spray as [COF-03](findings-and-fixes.md#cof-03). |
| Zoned harvest lot id not order-unique | Confirmed as [COF-04](findings-and-fixes.md#cof-04), with the reachability condition made explicit. |
| `place_limit_order` id collision | Confirmed as [COF-05](findings-and-fixes.md#cof-05). |
| Crops-only driver field split | Confirmed as [COF-06](findings-and-fixes.md#cof-06), including the exact `CAPACITY_EXCEEDED` path. |
| Spray label policy cannot reach `standard` | Re-derived as [COF-12](findings-and-fixes.md#cof-12) for the alias mismatch instead; the `standard` policy itself is documented as strict-only (`lat.md/compliance-trade.md`), so the earlier framing was dropped. |
| Inter-zone pest spillover compounds | Confirmed as [COF-07](findings-and-fixes.md#cof-07). |
| `settle_elevator` non-positive quantity -> harness error | Confirmed as [COF-08](findings-and-fixes.md#cof-08). |
| `BIN_FULL` points at `sell_grain` | Confirmed as [COF-09](findings-and-fixes.md#cof-09). |
| Mixed-unit redirect reports `lots[0].unit` | Confirmed as [COF-10](findings-and-fixes.md#cof-10). |
| `harvestToInventory` rounds every unit | Confirmed as [COF-11](findings-and-fixes.md#cof-11). |
| Prompt note: "proposed orders no longer consume seed before binding" | Re-verified as true: seed is consumed only after `isBoundWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts` lines ~1661-1682). |
| Prompt note: "every opening field carries zones + gridRef" | Re-verified as true (`src/farmbench/engine/scenario.ts#buildStartingState` lines ~729-750), which is what makes COF-03 the default path. |
| Prompt note: "opportunity slice reserves a persona-critical slot" | Re-verified in `src/farmbench/engine/observe.ts#selectObservedOpportunities`. |

## Limits

- No runtime evidence: a source-derived arithmetic contradiction or a missing
  invariant can prove a defect, but no claim here proves a dispatcher path
  succeeds today.
- Economic viability is evidence-limited: one committed reference year plus a
  documented band comment is not a persona profitability study.
- The `lat.md/` graph is large; peripheral livestock/bee/flower/web documents
  were not read in full because the persona never uses those surfaces, except
  where a crop action depends on them.

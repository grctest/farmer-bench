# Stage 2 — Tool exposure

**Question:** is the consultation request registered, routed and callable from a fixed-seed
`--seed 1` run?

## Contract

`lat.md/information-programs.md#Professional consultations` names
`tools/registry/consultation.ts#consultationToolEntries` (`manage_consultation`) and the
`consult_union_rep` direct entry. `lat.md/tools.md#Tool registry` says the immutable
registry is the sole source of callable tools and `providerVisibleTools` hides placeholders.

## Live call chain (source-verified)

- `src/farmbench/tools/registry/consultation.ts:59` `consultationToolEntries` registers
  `manage_consultation` (order 92.6, phase `M/A/E`, explicit closed `inputSchema`) and
  `consult_union_rep` (order 92.65).
- `src/farmbench/tools/registry/consultation.ts:497` `consultationAliasToolEntries`
  registers `request_consultation` as an alias that forces `action: 'request'` and
  delegates to the canonical handler.
- `src/farmbench/tools/registry.ts:150` spreads `consultationToolEntries` into
  `TOOL_REGISTRY`; `registry.ts:987` spreads the alias; `registry.ts:977` merges
  `CONSULTATION_TOOL_ALIASES`.
- `manage_consultation` handler → `requestConsultation` (`engine/consultation.ts:376`),
  `applyNutritionistAdvice`, `cancelConsultation`, `resolveSecondOpinion`,
  `consultationsFor`, `consultEnablingTool`.
- Dispatcher admission: `runTick`/`invokeTool` → `availableToolsForState` filter →
  `validateToolArgs` (AJV, `additionalProperties: false`).

## Fixed-seed probe (`--seed 1`, morning day 1)

- `availableToolsForState(state, 'morning')` contains:
  `manage_consultation: true`, `request_consultation: true`, `consult_union_rep: true`.
- `invokeTool(session, 'manage_consultation', {action:'status'})` → code `OK`, payload has
  all six specialists:
  `vet(25000,2,.9,.04,false,[health])`,
  `agronomist(15000,3,.86,.12,true,[crop])`,
  `nutritionist(12000,2,.82,.10,true,[nutrition])`,
  `accountant(20000,5,.88,.02,false,[finance])`,
  `lawyer(30000,6,.84,.03,false,[contract])`,
  `union_rep(5000,1,.80,.06,false,[labour])`;
  budget `requestsUsed=0`, `requestsMax=24`, `maxPerSpecialist=6`.
- `invokeTool(session, 'request_consultation', {specialistId:'union_rep', topic:'labour',
  brief:'Second question about the crew wage grievance letter'})` → `OK`,
  `{id:'CONSULT-0-1-6', costCents:5000, specialistId:'union_rep', arrivalDay:2}`.
- `invokeTool(session, 'consult_union_rep', {brief:'Review the wage grievance letter for the
  farm crew'})` → `OK`, `{id:'CONSULT-0-1-6', costCents:5000, ...}`.

## Verdict

**Pass.** The consultation tools are registered, provider-visible, schema-closed and callable
through the fixed-seed dispatcher; the alias and the union-rep shortcut both route to the
same handler.

### Minor note

`request_consultation` and `manage_consultation` are both registered as agent-visible
entries. Tools that read the alias map (`CONSULTATION_TOOL_ALIASES`) get the same routing;
the duplication is benign but worth knowing when enumerating tools.

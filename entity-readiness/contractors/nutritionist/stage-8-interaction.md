# Stage 8 — Interaction with fields, herds, machines and staff

**Verdict: not functional for the nutritionist advice path.** Real herd/feed actions exist (`manage_livestock feed`, `mix_tmr`, `assess_copper_risk`) and change real state, but none of them is invoked by, gated on, or derived from a nutritionist consultation. The specialist is also distinct from vet and agronomist in the catalog.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `treat`/`change_plan` suggestion leads to a real ration/feed action | No such link; only consultation-suggestion consumer is crop/agronomist (`src/farmbench/tools/registry/field-work-resistance.ts:127-153`) | source-verified | Effective | Fail (NUT-001) |
| `investigate` leads to a feed test | Feed/forage test tools exist (`tools/registry/forage` via `src/farmbench/engine/forage.ts:567,654`) but are not driven by consult suggestion | source-verified | Effective | Fail |
| Only those actions change state | Ration state changes via `manage_livestock` feed (`tools/livestock/livestock.ts:17`, `registry-livestock.ts:400`) and `mix_tmr` (`tools/registry/inputs.ts:480-549`), independent of consult | source-verified | Effective | Pass for those tools, Fail for coupling |
| `assessCopperRisk` gates copper-supplement advice against a real threshold | `src/farmbench/engine/livestock-nutrition.ts:612-633` (`assessCopperRisk`), `:500` (`assessCopperPoisoning`), `:74` (`COPPER_TOXICITY_WITHDRAWAL_DAYS`); exposed as read-only `assess_copper_risk` (`tools/registry/w3-read-tools.ts:496-546`) and followup (`tools/livestock/registry-livestock-followups.ts:1099-1111`) | source-verified | Effective | Pass as standalone gate; Fail as advice gate |
| Nutritionist distinct from vet and agronomist | `SPECIALISTS` distinct ids (`consultation.ts:17-40`); `SPECIALIST_TOPICS` disjoint (`consultation.ts:99-108`) | source-verified | Exposed | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` request/status schema (`tools/registry.ts:243-256,392-413`). Ration tools are separate public tools: `mix_tmr` (`inputs.ts:480-483`, keys `grainLotId|grainKg|proteinLotId|proteinKg|mineralLotId|mineralKg` via `stringArgAny`/`numberArg`, `:488-503`), `manage_livestock action:'feed'` (`livestock.ts:17`, `registry-livestock.ts:400`), `assess_copper_risk` (`w3-read-tools.ts:496-546`). None accepts a `consultationId` or `suggestion` argument (`input-schema-fallbacks.json` per-tool keys; `tools/registry/inputs.ts:486-503`).
- **Registration / availability predicate.** `manage_consultation` is M/A/E with no prerequisite (`tools/registry/consultation.ts:22-24`); `mix_tmr` is in `inputs` domain (not `LIVESTOCK_ONLY_TOOLS`, `tools/registry.ts:485-517`) and validates inventory lots (`inputs.ts:516-536`); `manage_livestock` is livestock-gated (`registry.ts:485-517`).
- **Handler.** Consult handler returns a suggestion string only (`tools/registry/consultation.ts:70-80`). `mix_tmr` handler consumes lots and builds a ration lot (`inputs.ts:511-549`). `assess_copper_risk` handler derives assessment from state + args (`w3-read-tools.ts:528-546`).
- **Engine mutation.** Consult writes record/notice only (`consultation.ts:263-274,331-344`). `mix_tmr` creates a `tmr-ration` inventory lot and consumes component lots (`inputs.ts:480-549`, continuation). `assess_copper_risk` is explicitly read-only (`w3-read-tools.ts:505`; `livestock-followups.ts:1099-1111`). No mutation is shared.
- **Scheduler / Night caller.** Consult reply at finance Night (`finance-system.ts:139`); ration work happens through direct tool calls, not a work order bound by the scheduler (`lat.md/scheduler.md:3-5`, `committed-artifact` — feeding/watering chores mutate herd state directly).
- **Persisted state + invariants.** Consult seam validated by `assertConsultationState` (`invariants-extra.ts:1006-1044`); ration lots validated by inventory/ledger invariants (`invariants.ts` hub, `lat.md/invariants.md:11`). The two seams are never cross-validated.
- **Observation / alert.** Copper risk feeds alerts via `assessCopperRisk` in `observe-alerts.ts:1294-1307,1443-1474`, naming `assess_copper_risk` as enabling tool — independent of any consult. Consult alerts name no ration tool (`consultation.ts:354-367`).
- **Ledger / NAV settlement.** Consult fee once (`consultation.ts:246-262`); ration/feed costs post through their own tool paths (`inputs.ts` / `manage_livestock` handlers), never as a consequence of advice.
- **Exact source symbols / evidence class.** All `source-verified`; domain ownership from `lat.md/livestock-systems.md#Nutrition and growth` and `lat.md/nutrient-herd-detail.md` is `committed-artifact`.
- **Runtime status.** Not re-probed.

## Gap

NUT-001 (Critical): advice and action are distinct products; the action product exists but is not wired to this specialist. NUT-009-style copper concern is absorbed here: `assessCopperRisk` is a real safety model but is not applied to any nutritionist recommendation because the recommendation carries no ration content.

# Stage 1 — Identity, service ID and discovery

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening (`standard`, cash 10,000,000¢, operating line 5,000,000¢), horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 1.1 | `SPECIALISTS.accountant` is `{label:'Accountant', costCents:20_000, lagDays:5, accuracy:0.88, bias:0.02, conflict:false}` | source-verified | `src/farmbench/engine/consultation.ts#SPECIALISTS` (lines 61–68) |
| 1.2 | Accountant is qualified for the `finance` topic only | source-verified | `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` (line 166) |
| 1.3 | `requestConsultation` rejects a topic outside the specialist's scope instead of answering it | source-verified | `#requestConsultation` (lines 386–398) |
| 1.4 | Exactly one `manage_consultation` registration exists; no shadow/placeholder entry | source-verified | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (lines 59–357); uniqueness assert `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `TOOL_BY_NAME` (lines 908–917) |
| 1.5 | `request_consultation` is a provider-visible alias that reuses the canonical schema and handler, not a second dispatcher | source-verified | `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES` (32–34), `#consultationAliasToolEntries` (427–444), `src/farmbench/tools/registry.ts#TOOL_NAME_ALIASES` (936–940) |
| 1.6 | Both names are in the exported schema set; `manage_consultation` appears once | source-verified | `src/farmbench/tools/registry.ts#providerVisibleTools` (968–970), `#exportToolSchemas` (1157–1218) |
| 1.7 | The request schema admits specialist, topic and brief in both camelCase and snake_case spellings, plus `requestKey`/`key` | source-verified | `registry/consultation.ts` inputSchema (67–163); `src/farmbench/tools/registry.ts#CONDITIONAL_REQUIRED_TOOL_ARGS` (625–634); `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (354–402) |
| 1.8 | Fee, lag, accuracy, bias and topics are discoverable before committing through the tool description and `action:'status'` | source-verified | `registry/consultation.ts` description (164–165), status branch (211–278) |
| 1.9 | The specialist id is a static key; a record keeps `specialistId` across ticks and the year boundary | source-verified | `SPECIALISTS` (36–85); `#consultationsForYear` (302–309) |
| 1.10 | Pre-booking specialist terms are not in the observation; only post-request alerts appear | source-verified | no `SPECIALISTS` reference in `src/farmbench/engine/observe.ts` / `observe-views.ts`; `#consultationAlerts` (1422–1521) |
| 1.11 | Accountant standing-neutrality is not stated in the description (the lawyer's is) | source-verified | `registry/consultation.ts` description (165) vs `SPECIALISTS.accountant.conflict` |

## Full trace

- **Public tool/action and schema.** `manage_consultation` (`action`/`verb` = `request` | `status` | `apply_advice` | `cancel` | `resolve_second_opinion`), closed object (`additionalProperties:false`) with `specialistId|specialist_id`, `topic|subject`, `brief|question`, `requestKey|key`, `id|requestId`, `secondId|secondConsultationId`, `consultationId`. `allOf[0]` requires `action` or `verb`; `allOf[1]` requires the three request groups only when the action is `request`. Alias `request_consultation` inherits this raw schema.
- **Registration and availability predicate.** `domain:'observe'`, `phase:'M/A/E'`, order 92.6; no `available`, `prerequisite`, `placeholder` or `agentSafe:false`, so `availableToolsForState` admits it in morning/afternoon/evening (and the alias when the canonical name is admitted). Phase lock: Night is non-interactive, so a request cannot be made at Night.
- **Handler.** `registry/consultation.ts` request branch (174–210) → `requestConsultation(state, specialistId, topic, brief, state.clock, requestKey)`.
- **Engine mutation.** For the accountant: `extendedSystems.consultations.requests` gains one record (507–522); `ledger` gains the fee posting; `finance.cashCents` is reset to ledger cash (540–547). No reputation write for the accountant (548–580 cover vet/agronomist/nutritionist only).
- **Scheduler/Night caller.** `#advanceConsultationNight` is called by `src/farmbench/engine/finance-system.ts#createFinanceSystem` at line 184 of the Night composer; no tool calls it.
- **Persisted state and invariants.** `ConsultationState.requests` (264–266), validated by `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (1565–1648): unique ids, 24 retained, 6 per specialist-year, catalog fee exact for the accountant, brief ≥ 12 chars, valid topic and conflict flag.
- **Observation/alert.** After booking, `#consultationAlerts` publishes a pending card with specialist id/label, topic, arrival day, brief quality, cost, used/max and per-specialist used/max; the `CONSULT_REPLY_READY` notice maps to `manage_consultation` (`src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`, line 4501).
- **Ledger/NAV settlement.** Stage 1 only establishes identity; the 20,000¢ debit is traced in stage 10.
- **Exact source symbols.** `SPECIALISTS`, `SPECIALIST_TOPICS`, `requestConsultation`, `consultationToolEntries`, `consultationAliasToolEntries`, `CONSULTATION_TOOL_ALIASES`, `providerVisibleTools`, `exportToolSchemas`.
- **Evidence class.** Source-verified; no runtime probe.

## Gate verdict

- **Exposed: pass.** One entry, correct phase/domain, provider-visible, schema admits the accountant id and every request argument/alias. The alias is not a second handler.
- **Reachable: pass.** No opening-state, inventory, cash (10,000,000¢ ≥ 20,000¢), certification or enabling-tool prerequisite. The accountant id cannot be collapsed into the lawyer or union rep: `consult_union_rep` hard-codes `union_rep`, and the only alias maps to `manage_consultation`.
- **Not yet applicable:** executed/effective/settled gates belong to later stages.

## Findings

- **ACC-L1** (Low): the `request_consultation` alias schema still requires `action` or `verb` even though the alias injects `action:'request'`; the natural call `request_consultation({specialistId, topic, brief})` is rejected at the boundary. See [findings-and-fixes.md](findings-and-fixes.md#acc-l1).
- **ACC-L4** (Low): accountant no-conflict/standing-neutrality is not documented on the tool description, unlike the lawyer's. See [findings-and-fixes.md](findings-and-fixes.md#acc-l4).

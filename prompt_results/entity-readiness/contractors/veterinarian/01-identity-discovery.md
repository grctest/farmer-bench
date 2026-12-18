# Stage 1 – Identity, service ID and discovery

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

The specialist id is exactly `vet`; `SPECIALISTS` carries the display name, 25,000¢ fee, 2-day lag, 0.90 accuracy, 0.04 bias, no conflict flag and the `health` topic; `SPECIALIST_TOPICS` routes `health` to it; `consultationToolEntries` exposes `request_consultation` once with a complete schema; `exportToolSchemas` publishes it provider-visibly.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 1.1 | Specialist id is `vet` with label `Veterinarian` | source-verified | `src/farmbench/engine/consultation.ts#SPECIALISTS.vet` (l.37-44, label l.38) | Pass |
| 1.2 | Fee 25,000¢, lag 2 days, accuracy 0.90, bias 0.04, conflict `false` | source-verified | `consultation.ts#SPECIALISTS.vet` (l.39-43) | Pass (base fee; standing scales the charge – Stage 5) |
| 1.3 | `SPECIALIST_TOPICS` routes `health` to `vet` only | source-verified | `consultation.ts#SPECIALIST_TOPICS` (l.160-169; vet l.163) | Pass |
| 1.4 | Closed topic vocabulary contains `health` | source-verified | `consultation.ts#CONSULT_TOPICS` (l.144-151) | Pass |
| 1.5 | Exactly one `vet` entry in `SPECIALISTS` | source-verified | `consultation.ts#SPECIALISTS` (l.36-85) | Pass |
| 1.6 | A booking tool exists and is registered once | source-verified | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (l.59-413) → `src/farmbench/tools/registry.ts` (l.149) | Pass (`manage_consultation`, order 92.6) |
| 1.7 | `request_consultation` is exposed once | source-verified | `consultation.ts#consultationAliasToolEntries` (l.427-444) → `registry.ts` (l.948-951) | Pass (once, but see VET-102) |
| 1.8 | The prompt premise "`consultationToolEntries` exposes `request_consultation`" | source-verified | `consultationToolEntries` (l.59) contains only `manage_consultation` and `consult_union_rep` | Premise corrected: the alias lives in `consultationAliasToolEntries` |
| 1.9 | Schema admits specialist choice, brief, topic and aliases | source-verified | `consultation.ts` schema (l.67-163): `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key`, `id`/`requestId`/`consultationId`, `secondId`/`secondConsultationId`; `additionalProperties: false` | Pass for `manage_consultation` |
| 1.10 | `request_consultation` is usable at the dispatcher boundary | source-verified | `src/farmbench/runner/tool-validation.ts#validateToolArgs` (l.290, l.317) + `#unsupportedToolArgs` (l.134-160) over `handlerArgSurfaceFor('request_consultation')` (`src/farmbench/tools/input-schema-fallbacks.ts` l.680-698; no entry in `TOOL_ARG_KEYS_BY_NAME`, l.297-325) | **Fail** – `specialistId`, `topic`, `brief`, `requestKey` classify as unsupported (VET-102) |
| 1.11 | `exportToolSchemas` publishes the consult tools provider-visibly | source-verified | `registry.ts#providerVisibleTools` (l.968-970), `#exportToolSchemas` (l.1157-1171) | Pass: `manage_consultation` and `request_consultation` both exported |
| 1.12 | The tool description tells an agent that a vet exists | source-verified | `consultation.ts` description (l.164-165) | **Fail** – the description enumerates lawyer, accountant, crop, union rep and nutritionist but never the vet (VET-113) |
| 1.13 | Status readout lists the vet | source-verified | `consultation.ts` status `specialists` (l.226-237, from `Object.entries(SPECIALISTS)`) and `vetStanding` (l.250) | Pass |
| 1.14 | No duplicate/shadow registration | source-verified | `registry.ts#TOOL_BY_NAME` uniqueness throw (l.908-917) | Pass |
| 1.15 | Vet is discoverable in the guided human action catalog | committed-artifact | `src/_astro/src/game/action-catalog.ts` (no `vet`/`consult`/`call_vet`/`pregnancy_check` entries) | Gap (folded into VET-113) |

## Vet-facing tool surface (source-verified)

| Tool (order) | Role in the vet loop | Source |
|---|---|---|
| `manage_consultation` (92.6) | Book/status/cancel/second-opinion for the `vet` specialist | `tools/registry/consultation.ts` l.59-357 |
| `request_consultation` (92.61) | Provider-visible alias of the request branch | `tools/registry/consultation.ts` l.427-444 |
| `consult_union_rep` (92.65) | Separate specialist shortcut (not vet) | `tools/registry/consultation.ts` l.358-412 |
| `manage_livestock` (81) | `call_vet`, `pregnancy_check`, `assist_birth`, `dry_off`, `parturition`, routine procedures, restricted-product `treat` | `tools/livestock/livestock.ts` l.88-101; `registry-livestock-husbandry.ts` l.1586-1608 |
| `quarantine_herd` (81.12) | Bought-in quarantine clock (not cleared by the vet) | `tools/livestock/livestock.ts` l.152-165 |
| `husbandry_task` (90) | Recorded duty of care, including a 15,000¢ vet task | `tools/registry/animal-care.ts` l.360-... |
| `issue_vet_script` (92.9) | Priced 8,000¢ script for `call_vet`/euthanasia | `tools/registry/animal-care.ts` l.1527-1596 |
| `euthanize_livestock` (93) | Welfare euthanasia (15,000¢ + 2,500¢/head) | `tools/registry/animal-care.ts` l.1597-1730 |
| `schedule_health_programme` / `run_herd_diagnostic` / `get_herd_health_status` (94.1–94.3) | Preventive diagnostics, including a second pregnancy check | `tools/registry/herd-health.ts` l.22-135 |
| `schedule_sync_protocol` / `transfer_embryo` / `get_advanced_reproduction_status` (94.9–94.92) | Reproductive programme | `tools/registry/advanced-reproduction.ts` l.19-91 |

**Loop dimensions** – Tool/schema: `manage_consultation` request branch reads `specialistId|specialist_id`, `topic|subject`, `brief|question`, `requestKey|key` (`registry/consultation.ts` l.174-190); `request_consultation` is the forced-request alias (l.427-444). Registration/availability: `registry.ts` l.149 and l.948-951; phase `M/A/E`; no `available`/`prerequisite` predicate. Handler: `registry/consultation.ts` invoke l.166-355. Engine mutation: `requestConsultation` appends one record and posts the fee (`consultation.ts` l.507-547). Scheduler/Night: the reply is resolved by `advanceConsultationNight` in the Night finance composer (`finance-system.ts` l.184); no work order. Persisted state/invariants: `extendedSystems.consultations.requests`; `assertConsultationState` (`invariants-extra.ts` l.1563-1648). Observation/alert: `consultationAlerts` → `observe-views.ts` l.5061; notice code mapped at `observe-alerts.ts` l.4501. Ledger/NAV: `professional_fees` debit / `cash` credit (l.523-539); NAV reads cash (`scoring.ts` l.839). Source symbol: `SPECIALISTS` → `SPECIALIST_TOPICS` → `consultationToolEntries`/`consultationAliasToolEntries`. Evidence class: source-verified (no runtime probe).

## Full trace

- **Public tool/action and schema.** `manage_consultation` (`registry/consultation.ts` l.60-357): one tool with actions `request`, `status`, `apply_advice`, `cancel`, `resolve_second_opinion`; the request branch reads `specialistId|specialist_id`, `topic|subject`, `brief|question`, `requestKey|key` (l.174-190). `request_consultation` (l.427-444) is the same handler forced to `action=request`.
- **Registration.** `consultationToolEntries` is spread into `orderedTools` at `registry.ts` l.149; the alias is appended to `ALIAS_TOOL_ENTRIES` at l.948-951. `providerVisibleTools()` (l.968-970) unites registry and aliases; `exportToolSchemas()` (l.1157-1171) exports exactly that admitted set.
- **Availability predicate.** Neither `manage_consultation` nor `request_consultation` declares `available` or `prerequisite`; both are phase `M/A/E` and therefore advertised from the opening state (`availableToolsForState`, `registry.ts` l.1054-1088). The health-topic gate is inside the handler (`consultation.ts` l.399-411), not at discovery.
- **Handler.** `requestConsultation` (`consultation.ts` l.367-586) is the single booking authority for vet, agronomist, nutritionist, accountant, lawyer and union rep; no vet-specific branch exists except fee pricing and reputation.
- **Engine mutation.** Appends one `ConsultationRecord` to `extendedSystems.consultations.requests` (l.507-522, l.540-547) and posts the fee (l.523-539).
- **Scheduler/Night.** No work order; the reply is resolved by `advanceConsultationNight` inside the Night finance composer (Stage 3).
- **Persisted state and invariants.** `assertConsultationState` (`src/farmbench/engine/state/invariants-extra.ts` l.1563-1648) bounds the collection at 24, checks unique ids, the per-year/per-specialist cap, the fee band (vet 0.9–1.1 × 25,000, l.1587-1592), topic and suggestion vocabulary.
- **Observation/alert.** `consultationAlerts` (l.1422-1521) feeds `buildObservation` through `src/farmbench/engine/observe-views.ts` l.5061.
- **Ledger/NAV.** Fee debits `professional_fees` and credits `cash` (l.523-539); cash is re-derived from the ledger (l.545). Expenses reduce cash and therefore NAV (`src/farmbench/engine/scoring.ts#collectRawSums` l.766-878).
- **Exact source symbol.** `SPECIALISTS` → `SPECIALIST_TOPICS` → `consultationToolEntries`/`consultationAliasToolEntries` → `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`.

## Verdict

**Partial.** The vet identity, topic routing, status listing and provider export are present and singular. Discovery is weakened by three facts: the tool description omits the vet, the `request_consultation` alias cannot be dispatched with its documented arguments (VET-102), and a second 25,000¢ vet information product (`get_advice` source `herd_veterinarian`, `src/farmbench/engine/info-network.ts` l.82-91, 1-day lag) competes for the same "vet" search without a disambiguation hint.

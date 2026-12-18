# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface specialists, fees, confidence scopes and the enabling request tool?

## What works

- The `manage_consultation` **`status`** action publishes the full published table: `SPECIALISTS` (id, label, `costCents`, `lagDays`, `accuracy`, `bias`, `conflict`) and `SPECIALIST_TOPICS`, plus `requestsUsed`/`requestsMax`, `perSpecialistUsed`, `maxPerSpecialist`, lifetime use and vet/crop/nutritionist standing. Every retained request is republished with `arrivalDay`, `briefQuality`, `confidence`, `suggestion`, `expiresDay`, `deliverable` and `enablingTool`.
  - **Live caller chain:** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (`status` case, ~211–277) → `src/farmbench/engine/consultation.ts#consultationsFor`, `#SPECIALISTS`, `#SPECIALIST_TOPICS`, `#vetConsultStanding`, `#cropConsultantStanding`, `#nutritionistConsultStanding`, `#consultEnablingTool`.
- The tool **description** itself publishes the fee/lag/accuracy/bias/topic table for all six specialists, the 24/year and 6/specialist/year budgets, the refund rule and the "advisory, never hidden farm truth" boundary (source-verified, `registry/consultation.ts#manage_consultation.description`).
- **Observation:** `src/farmbench/engine/observe.ts#buildObservation` includes consultation alerts via `src/farmbench/engine/observe-views.ts` (import at line 127, spread of `consultationAlerts(state)` at line 5061) → `src/farmbench/engine/consultation.ts#consultationAlerts`. The alert shape carries `costCents`, `arrivalDay`, `briefQuality`, `conflictOfInterest`, `used`/`max`, `perSpecialist`/`maxPerSpecialist`, `suggestion`, `confidence`, `replyState` and `enablingTool` (`observe.ts#ObservationAlert`, ~2029–2040; `consultation.ts#ConsultationAlert`, ~1379–1419).
- Enabling tools are real: `consultEnablingTool` maps health → `manage_livestock action=call_vet`, `treat` → `spray_field`, `change_plan` → `record_crop_plan`, `investigate` → `scout_field`, `seek_second_opinion` → `manage_consultation action=resolve_second_opinion`, `no_action` → `none` (source-verified, `consultation.ts#consultEnablingTool`). `lat.md/providers.md` and `lat.md/tools.md` both describe this disclosure contract; `lat.md/tools.md#Tool contracts and perception` notes the enabling-tool integrity check.
- `request_consultation` is advertised as an alias of the single canonical tool (`CONSULTATION_TOOL_ALIASES`, `TOOL_NAME_ALIASES`, `INFORMATION_DOMAIN_TOOL_NAMES`), so an agent following that name is not steered to a phantom tool.

## What is broken or missing for an AI agent

- Nothing blocks orientation itself. The one caveat is that `request_consultation` is registered as an alias whose **schema is the canonical one**: the canonical schema's `allOf` requires an explicit `action` or `verb`, so the provider must still supply `action: "request"` when calling the alias. The `invoke` handler injects `action='request'` only *after* validation, so the alias is not a pure "just pass specialist/topic/brief" shortcut (source-verified, `registry/consultation.ts#consultationAliasToolEntries` + `dispatcher.ts#validateToolArgs`). A schema-driven provider sees the required `action` and will normally include it; this is a usability seam, not a routing failure.
- No runtime probe was run (operator instruction), so "reachable" here means static registration + dispatcher routing, not an executed `--seed 1` call.

## Evidence

- `lat.md/information-programs.md#Professional consultations`; `lat.md/tools.md#Agent tools`; `lat.md/providers.md` (line 96).
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries#status`, `#consultationAliasToolEntries`, `#CONSULTATION_TOOL_ALIASES`.
- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `#SPECIALIST_TOPICS`, `#consultEnablingTool`, `#consultationAlerts`.
- `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts` line 5061.
- `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES`, `#TOOL_NAME_ALIASES`.

# 111 — Verification

Method: read/grep/`lat_locate` only. No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers. Runtime **not re-probed**.

## Grep-verified symbols/callers (`src/**`)

- Engine: `requestConsultation` (`consultation.ts:306`) ← `registry/consultation.ts:157,334`, `engine/commands.ts:135`; `advanceConsultationNight:527` ← `finance-system.ts:198`; `resolveSecondOpinion:1007` ← `registry/consultation.ts:279` (no secondId argument at call site — read-verified); `contractReviewBlock:1284` ← `markets.ts:161,616,830`, `market-channels.ts:439`, none in `markets-tool-sell-spot.ts`; `unionRepLabourBlock:1222` ← `labor-payroll.ts:51`; `ConsultDeliverableKind:193` used in record/deliverable typing.
- `secondOpinion?.cleared` readers: `consultation.ts:815`, `field-work-resistance.ts:199`, registry status `:235,294`.
- Alias: `consultationAliasToolEntries` defined `registry/consultation.ts:379`; referenced in `registry.ts:32,851` (exportToolSchemas) only — not spread into `TOOL_REGISTRY`; `CONSULTATION_TOOL_ALIASES` used by `findTool` (`registry.ts:694`) and schema fallbacks.
- Caps/constants: `MAX_CONSULTATIONS=24`, `MAX_CONSULTS_PER_SPECIALIST=6`, `STALE_ADVICE_DAYS=90` (`consultation.ts:95-107`).

## Not run / not claimed

No tests/lint/checks/provider/dispatcher probe executed; regressions proposed only.

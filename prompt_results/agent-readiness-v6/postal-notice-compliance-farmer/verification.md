# Verification — Postal-notice compliance farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/information-programs.md`, `lat.md/engine-support.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/scoring.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `engine/letters.ts#LETTER_TEMPLATES:22`, `#LETTER_REQUIRED_ACTION_ARGS:74`, `#receiveLetters:216`, `#openLetter:306`, `#flagLetter:323`, `#letterDispatchRequest:340`, `#routeLetter:371`, `#lettersAlerts:440`; `tools/registry/letters.ts#lettersToolEntries:75`, `#letterDispatcher:37`; `engine/commands.ts:1-5`, `#letterActionDispatcher:124`, `:144`; `engine/operations-log.ts#fileOperationsLog`, `#appendOperationsLogEntry`; `engine/forage.ts#testForageLot`; `engine/consultation.ts#requestConsultation`; `engine/state/invariants-extra.ts#assertLettersState`.

## Method

Traced `TOOL_REGISTRY` → provider schemas → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → observation → ledger/NAV → invariants with direct reads. Confirmed MAIL-01 by listing all five `LETTER_TEMPLATES.requiredAction` values against `letterDispatcher`'s two branches and grepping `letterActionDispatcher` across `src/` (definition + public/test only). Confirmed MAIL-02 by checking no `fileOperationsLog` call exists in the live route path.

## Evidence classes used

- **source-verified** for every trace and both finding statuses.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state and profitability are not runtime-probed.
- Both findings require an authorized letter-routing probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified.

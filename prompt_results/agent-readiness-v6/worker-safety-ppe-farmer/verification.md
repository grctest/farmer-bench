# Verification - worker safety / PPE

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `42` (recorded setup; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | "standard diversified farm" via `buildStartingState` |
| Horizon | 365 days |
| Date of audit | 2026-12-13 |

## Evidence classes

- **source-verified** - read from current source at the cited symbol (all findings).
- **committed-artifact** - dated repo artifacts read but not treated as current proof (`tests/unit/engine/shop.test.ts`, `docs/reference/tools/*.json`).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports in this folder (WS-01, WS-02) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`orderedTools:133`, `TOOL_REGISTRY:787`, uniqueness assert `851-860`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `handlerArgSurfaceFor:699-717`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`TOOL_ARG_ALIASES:274-351`, `normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`, boundary `1268-1303`, invariants `1538-1555`).
- Safety/PPE/compliance: `src/farmbench/engine/safety.ts`, `safety-system.ts`, `labour-compliance.ts`, `labour-management.ts`, `lavor-system.ts` (injury/payroll/comp), `finance/payroll-night.ts`, `workforce.ts` (`attemptCertification`), `task-assignments.ts` (`cdlGateForHaul`).
- Bin entry: `src/farmbench/engine/bin-entry.ts`, `drying.ts#binEntryAllowed`, `storage-logistics.ts#storageAirForDay`, `src/farmbench/tools/registry/operations.ts`, `storage.ts`, `infrastructure.ts`.
- Observation/scoring/invariants: `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `state/invariants.ts`, `state/invariants-extra.ts`.
- Docs: `lat.md/environmental-systems.md`, `compliance-trade.md`, `machinery-labor.md`, `community-welfare.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- Exact single registration and phase of the four orientation tools, `buy_ppe`, `file_labour_compliance`, `pay_payroll`, `set_worker_schedule`, `rest_worker`, `train_worker`, `manage_workforce`, `bin_entry`, `manage_storage`, `get_bin_safety_status`.
- Provider-schema narrowing for `set_worker_schedule`, `buy_ppe`, `manage_workforce`, `manage_storage` (static derivation from `fallbackInputSchema` + `mutationToolArgKeys`; no app execution).
- Certification: closed ids, exam cost, seeded draw, pass/fail settlement, duplicate and cooldown gates, enforcement at spray/haul activation.
- PPE: purchase, hazard factor, coverage math, consumers in injury and machinery breakdown rolls, no depletion.
- Heat/ergonomics: live weather factor, strain rate inputs, injury roll, fatigue and recovery, availability gates.
- Bin entry: shared `performBinEntry`, ignored caller attestations, persisted harness/observer, absent oxygen writer, dust/fire loss, record cap and invariants, air-basis divergence.
- Employment: filing penalties, two Night authorities, payroll deadline/penalty, comp premium and claim settlement.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded injury frequency, 365-day profitability) - **not re-probed**.
- No test suite or check chain was run (workspace rules). `tests/` files were read only as committed artifacts.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` over `src/farmbench` for the named symbols (`attemptCertification`, `ppeHazardFactor`, `sprayPPEStocked`, `heatInjuryFactor`, `rollInjury`, `performBinEntry`, `binEntrySafety`, `fileLabourFiling`, `advanceLabourComplianceNight`, `workersCompPremiumCents`, `machineSaleQuoteCents`).
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-certification.md`, `03-ppe.md`, `04-heat-ergonomics.md`, `05-bin-entry.md`, `06-employment.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.

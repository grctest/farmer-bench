# Error stability

**Verdict: partially guarded.** Rejections consistently return structured envelopes and registered codes, and thrown errors classify without crashing — but the documented canonicalization step is dead code, and a large set of genuine rejection codes surface with `status:'error'` rather than `rejected`.

## Intent

`lat.md/tool-domains.md#Result codes`: "`canonicalToolCode` normalizes aliases, and `classifyToolError` maps thrown errors onto stable codes"; `toolStatusForCode` "derives the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status from a code". `lat.md/error-model.md#Tool result codes` repeats that "canonicalToolCode normalizes aliases, and classifyToolError maps thrown errors onto codes with a harness flag", and that `requireToolResultCode` "narrows them to the closed union at the dispatcher seam and rejects unregistered codes loudly". `lat.md/error-model.md#Harness faults` requires a non-`Error` throw never become `undefined`.

## Reality (code-traced)

- `src/farmbench/tools/tool-codes.ts:23-34` `CANONICAL_TOOL_ERROR_CODES` (10 codes); `:54-62` `LEGACY_TOOL_CODE_ALIASES` maps `UNKNOWN_ID → NOT_FOUND`, `UNKNOWN_TOOL → NOT_FOUND`, `UNKNOWN_ACTION → VALIDATION_ERROR`, `INSUFFICIENT_FUNDS → INSUFFICIENT_CASH`, `TOOL_NOT_AVAILABLE → PHASE_NOT_ALLOWED`; `:478-484` `canonicalToolCode`.
- **A grep over `src/` finds `canonicalToolCode` and `LEGACY_TOOL_CODE_ALIASES` referenced only inside `tool-codes.ts` itself.** `src/farmbench/runner/dispatcher.ts` never imports or calls `canonicalToolCode`: `envelope()` (`:514-535`) calls `requireToolResultCode(code)` (which only checks membership, `tool-codes.ts:470-475`) and passes the **raw** handler code through. So `UNKNOWN_ID` stays `UNKNOWN_ID` in the envelope; the documented canonical mapping never happens at runtime.
- `src/farmbench/tools/tool-codes.ts:517-531` `classifyToolError` is used at `dispatcher.ts:1147`: `HarnessError → HARNESS_ERROR` (harness flag, recorded via `pushHarnessError` at `:1148-1150`), `FarmBenchValidationError → VALIDATION_ERROR`, `FarmBenchError → error.code`, any other `TypeError`/`RangeError` or unknown → `HARNESS_ERROR`. `src/farmbench/core/errors.ts:171-173` `errorMessage` normalizes non-`Error` throws.
- `src/farmbench/tools/registry-types.ts:263-280` `toolStatusForCode`: succeeded codes → `ok`/`queued`/`partial`; harness → `error`; any known `UNKNOWN_*` → `rejected`; then boundary / `DOMAIN_REJECTION_CODES` / canonical / `NOT_FOUND` / `VALIDATION_ERROR` → `rejected`; everything else → `error`.
- `src/farmbench/tools/tool-codes.ts:402-430` `DOMAIN_REJECTION_CODES` has **27** codes. This is the fix proposed by v2 risk-first RF-11 and certified-organic CE-7 — it is present in the current tree. But 321 registered codes map to: **83 `rejected`, 235 `error`, 1 each `ok`/`queued`/`partial`**. Most of the 235 are informational/notice codes used only inside `data` (e.g. `BUNK_OK`, `WATER_OK`, `TREATMENT_OK`, `MOVEMENT_OK`, `DELIVERY_SCHEDULED`), but many are genuine top-level rejections.
- `src/farmbench/runner/dispatcher.ts:1164-1177` — an unregistered handler code becomes `HARNESS_ERROR` plus a harness fault, which fails closed.
- `src/farmbench/runner/dispatcher.ts:851-879` and `:1029-1044` — three identical failing calls lock with `LIMIT_REACHED` / `lockedUntilPhase:'next phase'`.

## Probe evidence (seed 1)

| Probe | Result | Classification |
|---|---|---|
| Unknown tool ×3 | `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `LIMIT_REACHED` (`reason:'third identical failing call locked for this phase'`) | guarded |
| `get_soil_report {field_id:'F-NOPE'}` | `VALIDATION_ERROR`, `reason:'field does not exist'` — not `NOT_FOUND` | partially guarded (code identity) |
| `manage_livestock {action:'feed'}` (fresh run, 1 herd) | `UNKNOWN_ID` (not canonical `NOT_FOUND`); status `rejected` only via the `UNKNOWN_*` branch | partially guarded |
| `sell_spot` evening (no quote) | `INVALID_SALE`, `status:'error'`, reason `no current spot quote is available` | **unguarded status** — actionable rejection classified as error |
| `dragonfruit` crop on `plant_field` | `UNKNOWN_CROP`, `status:'rejected'` | guarded |
| `buy_livestock {species:'cow', head:1e12}` | `HOUSING_CAP_EXCEEDED`, `status:'error'` | partially guarded (no crash) |
| `manage_consultation {action:123}` | handler `VALIDATION_ERROR` with `data.action` | guarded |
| `manage_sprayer clean` after `register` | `OK` for register and clean with `machineId:'field_sprayer'`; **no crash / no harness fault** | guarded — v2 crash finding stale |
| `toolStatusForCode` samples | `INVALID_SALE`/`SKILL_TOO_LOW`/`ELEVATOR_REJECTED`/`STAND_PLAN_REQUIRED`/`CROP_NOT_MATURE` → `error`; `MISSING_DOCUMENT`/`UNKNOWN_ID`/`UNKNOWN_TOOL` → `rejected` | mixed |

`INVALID_SALE` is a concrete used rejection code (`src/farmbench/tools/registry/markets.ts:197-212` and the evening probe) that is **not** in `DOMAIN_REJECTION_CODES`, so `sell_spot` with no quote returns `status:'error'`. `ELEVATOR_REJECTED`, `STAND_PLAN_REQUIRED`, `SKILL_TOO_LOW`, `MALTING_SPEC_REQUIRED`, `PLANTING_BLOCKED` (with `enablingTool`) are in the same situation.

## Cross-relevance

- `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md:17,68-70` (CE-7, "still-open", six codes → `error`) and `agent-readiness-v2/certified-organic-ecosystem-farmer/stage-6-programs-and-filings.md:24`: the six named codes (`MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CONSERVATION_NONCOMPLIANCE`, `DEADLINE_PASSED`, `FUNDS_EXHAUSTED`, `INVALID_APPLICATION`) are **all now in `DOMAIN_REJECTION_CODES`** and map to `rejected` — **stale/fixed**.
- `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md:62-63` proposed adding `DOMAIN_REJECTION_CODES`; that fix landed, but the broader `error`-mapped rejection set remains.
- `agent-readiness-v2/identity-preserved-contract-grain-farmer/stage-6-settlement.md:23` — `MALTING_SPEC_REQUIRED` / `PLANTING_BLOCKED` lack `enablingTool`; both also map to `error` unless `enablingTool` code path uses `VALIDATION_ERROR`.
- `agent-readiness-v2/identity-preserved-contract-grain-farmer/stage-4-production.md:18` — `manage_sprayer clean` crash is **fixed** in current `src/farmbench/engine/sprayer-hygiene.ts:293-306` (destructuring `...rest` instead of assigning `undefined`); probe confirms no crash.
- `agent-readiness/implementation-status.md:84-87` records registration of new codes in `tool-codes.ts`; no change to canonicalization there.

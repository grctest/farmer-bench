# Stage 2 — Inspection (`underwriterInspection` gate)

**Question.** Is coverage gated on a real underwriter inspection with a specific
enabling tool, and is that inspection agent-operable and observable?

**Answer. No.** The pure helper `underwriterInspection` is live but **only** called
by `inspectNonCropPolicy`, which has **no tool and no Night caller**. The inspection
key it returns is never persisted, the `noncrop_records_missing:` marker it reads is
never written, and its exclusions/renewal offer never reach state or an observation.
This is the prompt's **INS-02**, confirmed still open at its current symbol owner.
**Stage not functional.**

## Gate classification

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | FAIL | No inspection tool exists in `insuranceToolEntries` or anywhere in `TOOL_REGISTRY`. **source-verified** (grep of `inspectNonCropPolicy` shows only its definition and internal self-reference). |
| Reachable | FAIL | No state predicate can expose an inspection action; the gate is unreachable from tool calls. **source-verified**. |
| Executed | FAIL | `inspectNonCropPolicy` is never invoked; `underwriterInspection` is invoked only inside it (`non-crop-insurance.ts:323`). **source-verified**. |
| Effective | FAIL | `premiumUpliftPct`, `exclusions` and `renewalOffered` are computed but never influence premium, coverage or a claim. **source-verified**. |
| Observable & recoverable | FAIL | `nonCropInspectionKey` (`noncrop_inspection:<policy>:<year>`) is never written; `get_insurance_status` publishes `exclusions: []` by default. **source-verified**. |
| Settled & durable | N/A | No posting is tied to inspection. |
| Repeatable & economical | N/A | No inspection loop exists. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Helper exists and is pure | `engine/non-crop-insurance.ts#UnderwriterInspection:262-266`, `#underwriterInspection:272-294` (upkeep debt → +0.1 / `NEGLIGENT_MAINTENANCE`; missing records → +0.2 / `RECORDS_INADEQUATE`; `renewalOffered = !recordsMissing`) | source-verified |
| Wrapper exists | `engine/non-crop-insurance.ts#inspectNonCropPolicy:303-326`; derives upkeep debt from machine condition and reads `noncrop_records_missing:<policy>:<year>` | source-verified |
| **No caller** | Global search: `inspectNonCropPolicy` appears only at `non-crop-insurance.ts:303` (definition) and `:324` (inside itself via `nonCropInspectionKey`); no import in any tool registry or Night module | source-verified |
| Inspection key never persisted | `#nonCropInspectionKey:296-301` produces `noncrop_inspection:<policy>:<year>`; no `applications.push(...)` of that key exists in `src`; `noncrop_inspection` occurs only in `non-crop-insurance.ts` | source-verified |
| Records-missing marker never written | `noncrop_records_missing:` read at `non-crop-insurance.ts:317-321`; no write site in `src` | source-verified |
| Exclusions never surface | `NonCropPolicyStatus.exclusions` (`non-crop-insurance.ts:870`) defaults to `[]` at `:910`; no caller supplies inspection output | source-verified |
| Public engine barrels only | `inspectNonCropPolicy` is not exported in `public/engine.ts` / `engine-production.ts` (only `nonCropPolicyStatus`, `assetCovered`, `underwriterInspection` are). A barrel export is not a caller. | source-verified |
| Design intent | `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` describes non-crop cover and coinsurance but publishes no inspection tool; `lat.md/information-programs.md#Insurance` likewise names no inspection action | source-verified |

## Complete trace

| Element | Current reality |
| --- | --- |
| **Public tool / action** | None. No `inspect_*` or `underwriter_*` entry in `insuranceToolEntries` (`registry/insurance.ts:173-1681`). |
| **Exact schema** | N/A — no schema exists for an inspection action. |
| **Registration / availability predicate** | N/A. |
| **Handler** | None. The only body is `engine/non-crop-insurance.ts#inspectNonCropPolicy:303-326`, unreachable from `invokeTool` (`runner/dispatcher.ts#invokeToolCore:1084`, handler call at `:1556`). |
| **Engine mutation** | None: `inspectNonCropPolicy` returns a value and a key but never writes to `FarmState`. |
| **Scheduler / Night caller** | None in `finance-system.ts` Night order, `lending-night.ts#settlementSweepsNight:106`, or `insurance-night.ts`. |
| **Persisted state / invariants** | The intended marker `noncrop_inspection:<policy>:<year>` is never appended to `programsState.applications`; no invariant references it. |
| **Observation / alert** | No notice; `get_insurance_status` (`observe.ts:1190-1265`) does not expose inspection status or exclusions. |
| **Ledger / NAV settlement** | None. The helper's `premiumUpliftPct` is not wired to `renewalPremiumCents` (`non-crop-insurance.ts:244-259`), which uses only claim count. |
| **Exact source symbol** | `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection`, `#inspectNonCropPolicy`, `#nonCropInspectionKey`. |
| **Evidence class** | source-verified (definition plus exhaustive caller search). Runtime behavior not re-probed. |

## Resolved-since-prior-audit guard

This is **not** a newly discovered item: the prompt's "Current implementation notes"
(name it as **INS-02, still open**) and the re-audit guard are honoured here. The
finding is re-derived at the current owner (`non-crop-insurance.ts#inspectNonCropPolicy:303`)
and is **not** re-reported as a resolved item. See [verification.md](verification.md).

## Findings raised here

- **NCAI-04 / INS-02 (High)** — inspection gate is dead code and not agent-operable.

See [findings-and-fixes.md](findings-and-fixes.md).

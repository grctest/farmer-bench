# Stage 6 — Result codes

## Scope

Consistency of `ok` / `queued` / `partial` / `rejected` / `error` derivation from `toolStatusForCode`, envelope status, and canonical code normalization.

## Documented contract

- `lat.md/tool-domains.md` (Result codes): `toolStatusForCode` collapses the wire vocabulary into `ok`/`queued`/`partial`/`rejected`/`error`; `QUEUED` and `PARTIAL_FILL` are accepted outcomes; `classifyToolError` maps agent mistakes to `VALIDATION_ERROR` and harness faults to `HARNESS_ERROR`.
- `lat.md/error-model.md` (Tool result codes; Error taxonomy): `ToolInputError`/`FarmBenchValidationError` → `VALIDATION_ERROR` (`harness: false`), `HarnessError`/unexpected → `HARNESS_ERROR` (`harness: true`), domain rejections keep stable codes.
- `lat.md/runner-internals.md` (Guards, limits, and validation): unregistered handler codes fail loudly via `requireToolResultCode`.

## Source inspected

- `src/farmbench/tools/registry-types.ts#toolStatusForCode`, `#toolSucceeded`, `#ACCEPTED_TOOL_RESULT_CODES`.
- `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `#BOUNDARY_RESULT_CODES`, `#LEGACY_TOOL_CODE_ALIASES`, `#canonicalToolCode`, `#isHarnessFaultCode`, `#isBoundaryResultCode`, `#isDomainRejectionCode`, `#classifyToolError`, `#requireToolResultCode`.
- `src/farmbench/runner/dispatcher.ts#envelope` (canonicalization + status derivation), `#rejectedToolEnvelope`.

## Runtime observations (seed `1`)

Probe: `probes/probe-dispatcher-stress.seed1.ts` (section `resultCodes`).

### `toolStatusForCode` table

| Code | Status |
|---|---|
| `OK` | `ok` |
| `QUEUED` | `queued` |
| `PARTIAL_FILL` | `partial` |
| `PHASE_NOT_ALLOWED` | `rejected` |
| `VALIDATION_ERROR` | `rejected` |
| `LIMIT_REACHED` | `rejected` |
| `NOT_FOUND` | `rejected` |
| `ROUND_BUDGET_EXHAUSTED` | `rejected` |
| `BATCH_TOO_LARGE` | `rejected` |
| `PHASE_ADVANCEMENT_NOT_FINAL` | `rejected` |
| `BANKRUPT` | `rejected` |
| `HARNESS_ERROR` | `error` |
| `UNKNOWN_TOOL` | `rejected` |
| `TOOL_NOT_AVAILABLE` | `rejected` |

### Envelope agreement

| Scenario | Envelope `code` | Envelope `status` | Matches derivation |
|---|---|---|---|
| `get_observation` | `OK` | `ok` | yes |
| unknown tool (`ghost_tool`) | `NOT_FOUND` | `rejected` | yes |
| `get_observation {dry_run:true}` | `VALIDATION_ERROR` | `rejected` | yes |
| over-budget `invokeToolCore` | `ROUND_BUDGET_EXHAUSTED` | `rejected` | yes |
| third identical failing call | `LIMIT_REACHED` | `rejected` | yes |
| Night mutation | `PHASE_NOT_ALLOWED` | `rejected` | yes |
| `end_day` outside reflection | `NOT_IN_REFLECTION` | `rejected` | yes |

### Canonicalization observation

`invokeToolCore` returns `UNKNOWN_TOOL` from the unknown-tool branch, but `envelope()` passes it through `canonicalToolCode` (`UNKNOWN_TOOL` → `NOT_FOUND`) before emitting the envelope; the probe observed `code: "NOT_FOUND"`. `lat.md/tool-domains.md` says "`canonicalToolCode` is opt-in only: the dispatcher leaves legacy codes on the wire for agent-visible stability", which contradicts the live behavior (see [findings-and-fixes.md](findings-and-fixes.md) F-7).

No `HARNESS_ERROR` was triggered in the probes (no handler returned an unregistered code or threw unexpectedly). `classifyToolError` and `requireToolResultCode` are source-verified only (`source-verified`).

## Verdict for stage 6

**Pass with documentation finding.** `toolStatusForCode` derives statuses consistently and every observed envelope matched. The only discrepancy is the stale documentation claim about legacy codes remaining on the wire.

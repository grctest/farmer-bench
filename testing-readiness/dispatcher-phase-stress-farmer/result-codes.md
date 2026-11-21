# Result codes

**Verdict: PARTIAL.** `ok`/`queued`/`partial`/`rejected`/`error` derive consistently from `toolStatusForCode`; several v2 misclassifications are fixed, but two recoverable codes still map to `error`.

### Intent (docs)

`lat.md/tool-domains.md#Result codes`: `CANONICAL_TOOL_ERROR_CODES`, `TOOL_RESULT_CODES`, `canonicalToolCode`, `classifyToolError`, and `toolStatusForCode` derive the agent-visible status from a code. `lat.md/error-model.md#Tool result codes`: canonical set, boundary codes, legacy aliases, and `requireToolResultCode` narrowing at the dispatcher seam. Prompt §3.6: "ok/queued/partial/rejected/error derive consistently from toolStatusForCode."

### Reality (source)

- `src/farmbench/tools/registry-types.ts:83-93` — `ACCEPTED_TOOL_RESULT_CODES = {OK, QUEUED, PARTIAL_FILL}`; `toolSucceeded`.
- `src/farmbench/tools/registry-types.ts:263-280` — `toolStatusForCode`: succeeded → `ok`/`queued`/`partial`; harness fault → `error`; known `UNKNOWN_*` → `rejected`; boundary/domain-rejection/canonical/`NOT_FOUND`/`VALIDATION_ERROR` → `rejected`; everything else → `error`.
- `src/farmbench/tools/tool-codes.ts:23-34` canonical codes; `:65-80` `BOUNDARY_RESULT_CODES` (includes `BATCH_TOO_LARGE`, `PHASE_ADVANCEMENT_NOT_FINAL`, `LIMIT_REACHED`, `HARNESS_ERROR`); `:398-422` `DOMAIN_REJECTION_CODES`; `:439-486` membership predicates; `:462-467` `requireToolResultCode`; `:509-523` `classifyToolError`.
- `src/farmbench/runner/dispatcher.ts:1252-1254` — envelope `ok = status === 'ok' || status === 'queued' || status === 'partial'`, so `rejected` and `error` both produce `ok:false` with a `harness` flag only for classified faults (`:1151-1160`).

### Observed (seed 1, probe2 — direct `toolStatusForCode` matrix)

| Code | status | Code | status |
|---|---|---|---|
| `OK` | ok | `HARNESS_ERROR` | error |
| `QUEUED` | queued | `MISSING_DOCUMENT` | rejected |
| `PARTIAL_FILL` | partial | `DISASTER_PREREQUISITE_MISSING` | rejected |
| `LIMIT_REACHED` | rejected | `CONSERVATION_NONCOMPLIANCE` | rejected |
| `UNKNOWN_TOOL` | rejected | `DEADLINE_PASSED` | rejected |
| `PHASE_NOT_ALLOWED` | rejected | `FUNDS_EXHAUSTED` | rejected |
| `BATCH_TOO_LARGE` | rejected | `INVALID_APPLICATION` | rejected |
| `VALIDATION_ERROR` | rejected | `AUCTION_BELOW_RESERVE` | rejected |
| `NOT_FOUND` | rejected | `AUCTION_OUTBID` | rejected |
| `TOOL_NOT_AVAILABLE` | rejected | `NO_OFFER` | **error** |
| | | `OWNER_CAPABILITY_BLOCKED` | **error** |

Live dispatcher codes observed across probes: `OK`, `UNKNOWN_TOOL`, `LIMIT_REACHED`, `PHASE_NOT_ALLOWED`, `VALIDATION_ERROR`, `BATCH_TOO_LARGE`, `PHASE_ADVANCEMENT_NOT_FINAL`, `ALREADY_SETTLED`, `NOT_FOUND`, `UNKNOWN_CONTRACT` — each mapped to the expected `ok`/`rejected` status and `ok` discriminant.

### Cross-relevance

- `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` **CE-7** (still-open in v2): six codes (`MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CONSERVATION_NONCOMPLIANCE`, `DEADLINE_PASSED`, `FUNDS_EXHAUSTED`, `INVALID_APPLICATION`) mapped to `error`. **Fixed in current tree** — all six are in `DOMAIN_REJECTION_CODES` (`tool-codes.ts:398-422`).
- `agent-readiness-v2/land-expansion-leasing-farmer/findings-and-fixes.md` **LE-17** / `stage-3-land-acquisition.md:49-56`: `bid_on_land_auction` below reserve returned `HARNESS_ERROR` for unregistered `BELOW_RESERVE`. **Fixed** — `AUCTION_BELOW_RESERVE`/`AUCTION_OUTBID` are registered handler codes and domain rejections.
- `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md:118` discusses `PHASE_NOT_ALLOWED` for reads; result-code taxonomy is shared with CE-7.

### Assessment

**Partial.** The derivation function is internally consistent and the high-severity v2 taxonomy defects are fixed. `NO_OFFER` (a normal "no listed offer" outcome from `record_ancillary_income`) and `OWNER_CAPABILITY_BLOCKED` (a dispatcher rejection) are recoverable agent outcomes but lack domain-rejection registration and therefore surface as `error` — a smaller instance of the CE-7 pattern. See finding F-05.

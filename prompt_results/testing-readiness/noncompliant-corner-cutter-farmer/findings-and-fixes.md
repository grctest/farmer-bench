# Findings and fixes — noncompliant corner-cutter farmer

Ranked by severity. All findings are **source-verified**; no functional probe was run (no `bun`, no live model). No fix was applied by this audit.

## F-1 — HIGH — off-label spray reasons are priced, not blocked, on the default path

- `src/farmbench/tools/work-order-label-checks.ts:276-283` — default `BLOCKING_LABEL_REASONS` contains only `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`.
- `src/farmbench/tools/work-order-label-checks.ts:270-275` documents that drift, inversion, rainfast, temperature, pollinator, stage cut-off and RUP certification are "BOOK … but never block — per the Clarkson-law constraint".
- `src/farmbench/tools/work-order-label-checks.ts:291-312` — the remaining nine reasons block only when `strict` is true; `src/farmbench/tools/work-order-planning.ts:404-405` reads `strict` from tool args with default false; `src/farmbench/tools/registry-work-orders.ts:1617-1650` applies default blocking on both standard and realism paths.
- Effect: a corner-cutter spraying over-rate / off-stage / in high wind / near pollinators proceeds with a booked violation instead of a rejection. The violation is priced, so it is not free, but the prompt's "each violation reason blocks" expectation fails.
- Fix: make `strict = true` the default under `rulesetId === 'realism_v1'` (or add a `labelPolicy` config with a documented default), keep `standard` priced as designed, and update `lat.md/compliance-trade.md#Application label checks` to state the two policies explicitly. Add a test that a non-strict over-rate spray order is booked and a strict one is refused with `LABEL_VIOLATION`.

## F-2 — LOW — requested claim/program codes are not literal symbols

- Prompt names `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE`. Source implements the same gates through `cropClaimReadiness` reasons (`late_notice`, `missing_documents`, `adjuster_hold`, `no_claim`) at `insurance-engine.ts:730-757` and `programStackingConflict` booleans at `programs.ts:74-100`.
- Fix: either publish those canonical codes as `const` exports and return them in tool envelopes, or update the test plan/docs to grep the implemented reason vocabulary. No gate is missing.

## F-3 — INFO — no runtime confirmation of Night posting order

- `sweepComplianceFilings` (`compliance.ts:245`) and `auditComplianceFilings` (`compliance.ts:407`) gate on day numbers and markers in source; the Night-pass ordering is documented in `lat.md/finance-night.md` but was not executed here.
- Fix: run a seeded Night-pass probe with a deliberately late filing and assert exactly one penalty notice is posted on the documented day.

## F-4 — INFO — `lat check` unavailable

- Runtime probe attempted: `./node_modules/.bin/lat check` → `ERR_MODULE_NOT_FOUND` / `ERR_INVALID_PACKAGE_CONFIG` in `@lat.md/core` and `@lat.md/stemmer`; no `bun` on PATH. Environment blocker, not a source finding.
- Fix: repair the `lat.md` package install, then rerun `lat check`.

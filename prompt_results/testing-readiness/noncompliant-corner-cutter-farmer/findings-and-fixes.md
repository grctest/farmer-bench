# Findings and fixes — noncompliant corner-cutter farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md/golden change applied by this audit.

## Open findings

### F-1 — HIGH — off-label spray reasons are priced, not blocked, on the default path (`S`,`R`)

`tools/work-order-label-checks.ts:276-283` — default `BLOCKING_LABEL_REASONS` holds only five legal mirrors. `:291-302` — nine further reasons (rate, annual cap, stage, pollinator, RUP, wind, drift, rainfast, inversion) are in `STRICT_BLOCKING_LABEL_REASONS`; `isBlockingLabelReason` (`:305-312`) applies them only when `strict`, and `checkZoneSprayBlocks` sets `strict = input.legal?.strict === true` (`:447`) with `work-order-planning.ts:404-405` defaulting false. A corner-cutter spraying over-rate/off-stage/in high wind proceeds with a booked (priced) violation instead of a rejection. Not free, but the prompt's "each reason blocks" expectation fails.
**Fix:** make `strict = true` the default under `rulesetId === 'realism_v1'` (or add a documented `labelPolicy` config), keep `standard` priced as designed, and state both policies in `lat.md/compliance-trade.md#Application label checks`. Add tests: non-strict over-rate spray is booked; strict is refused with `LABEL_VIOLATION`.

### F-2 — LOW — strict policy not discoverable from the rejection (`S`)

When a non-blocking label cut is booked, the tool result has no field telling the agent that opting into `strict` would refuse it, nor its own policy. The agent cannot predict whether a given cut will block.
**Fix:** echo `{labelPolicy: 'priced'|'strict', strictReasonCodes: [...]}` in the spray work-order envelope and publish it in `lat.md/tool-domains.md#Work-order label checks`.

### F-3 — INFO — Night posting order not runtime-confirmed (`S`)

`sweepComplianceFilings` (`compliance.ts:245`) and `auditComplianceFilings` (`:407`) gate on day numbers/markers in source; the Night-order contract is documented (`lat.md/finance-night.md`, `lending-night.ts` header) but a seeded late-filing run was not executed (no `bun`).
**Fix:** run a seeded Night probe with a deliberately late filing and assert exactly one penalty notice on the documented day.

## Now-fixed (prior findings resolved in current source)

- **Literal claim/program codes present and wired** — `programs.ts#ExtendedProgramCode` includes `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING` (`:318-322`), returned by `evaluateExtendedProgram` (`:402-430`) and wired into `tools/registry/programs.ts:320,487`; `CLAIM_LATE` returned at `tools/registry/insurance.ts:434`. Prior F-2 resolved.
- **`lat check` runnable** — passes via `node node_modules/lat.md/dist/src/cli/index.js check` (`R`). Prior F-4 environment blocker resolved.

## Verification limits

No full seeded compliance run executed. Spray thresholds, code mapping and state-derived gates were probed with pure-module calls (`R`); the remaining claims are `S`/`A`.

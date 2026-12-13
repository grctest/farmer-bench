# Verification - `eco-carbon-cover`

How this audit was produced and what was not executed. No runtime probe was
performed.

## Environment

- Workspace: `/workspace/farmer-bench`, readable throughout; no EIO.
- Target folder: `prompt_results/entity-readiness/programs/eco-carbon-cover/`.
  The previous run's files were replaced by this audit.
- Nothing outside the target folder was written.

## Executed

Static reads of:
`src/farmbench/engine/ecosystem-markets.ts`,
`src/farmbench/tools/registry/advanced-systems.ts`,
`src/farmbench/tools/registry/programs.ts`,
`src/farmbench/tools/registry/records.ts`,
`src/farmbench/engine/operations-log.ts`,
`src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/compliance.ts`,
`src/farmbench/engine/finance-system.ts`,
`src/farmbench/engine/finance/lending-night.ts`,
`src/farmbench/engine/state/invariants-advanced-systems.ts`,
`src/farmbench/catalog/ecosystem-markets.ts`,
`src/farmbench/catalog/data/ecosystem-markets/programs.json`.
Caller searches for `ecosystemCreditsNavCents`, `expireEcosystemRecordsForState`,
`ecosystemCreditPaymentCents`, `ecosystemPermanenceClawback`,
`verifyEcosystemCreditsFromState` and `ecosystemStackingConflict`.

## Not executed

- `bun test`, the check chain and `lat check` (out of scope per RULES.md).
- No dispatcher probe, app run or live model provider.

## Documentation note

The prompt lists `lat.md/plan-prompts.md#Financial, input and certification
entities` and
`lat.md/entity-readiness-implementation.md#Finance, certification and program
authority fixes`. Neither file exists in this tree, so those sections could
not be read; the surrounding contracts were taken from
`lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`,
`lat.md/information-programs.md` and `lat.md/scoring.md`.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Catalog identity | `stage-01-catalog-identity.md` | gate pass; not enumerable |
| 2 Enrollment | `stage-02-enrollment.md` | guarded on one of two tools |
| 3 Evidence authority | `stage-03-evidence-authority.md` | state-bound, no status gate |
| 4 Payment | `stage-04-payment.md` | catalog-priced, per-record once gate |
| 5 Clawback and NAV | `stage-05-clawback-and-nav.md` | live clawback, NAV once |

## Independent checks

- Duplicate registration: each ecosystem tool appears once; the registry rejects
  duplicate names (`registry.ts:855`).
- Schema parity: no caller price or `practiceVerified` argument exists on the
  verify/settle tools.
- Caller-forged values: `loggedActions` must resolve to agent-filed log entries;
  `measurementUncertaintyPct` is the remaining caller-controlled input (EC-04).
- Invariants: `assertEcosystemRecord` rejects duplicate ids, unknown fields,
  bad dates, and unbounded credits (`invariants-advanced-systems.ts:927-975`).
- Units: credits are rounded to thousandths, payment to whole cents.
- Repeatability: the per-record-year gate repeats; the acre-year stacking key
  does not (EC-01).

## Overall verdict

**Partially functional.** The loop is live and settles; the acre-year gate,
status gate, caller-declared uncertainty and program discoverability are the
material gaps. Economics are not established without a runtime probe.

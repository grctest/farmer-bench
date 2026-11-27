# Verification record — `pollinator_friendly` certification audit

## Frame recorded

- Seed: `farmbench` (declared only; **no runtime evidence used**).
- Ruleset: `standard`. Opening scenario: catalog opening state (four phases, 365-day horizon, yearIndex 0).
- Horizon: 365 days. No seed-dependent or profitability claim is made.

## What was actually done

- Direct reads of all cited `src/farmbench` files: `engine/certifications.ts` (full), `tools/registry/certification.ts` (full), `catalog/data/certifications/certifications.json` (full), `engine/commercial-helpers.ts`, `engine/contractor-capacity.ts`, `engine/reputation.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/programs.ts` (symbol locations), `tools/registry.ts` (registration/schema/availability), `engine/observe.ts` (compact observation), `engine/observe-alerts.ts`, `engine/finance/lending-night.ts` (caller line).
- Direct reads of `lat.md/machinery-labor.md`, plus targeted extracts of `lat.md/compliance-trade.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`, `lat.md/marketing-channels.md`, `lat.md/information-programs.md`, and prior report text in the target folder.
- Caller search for `resolveCertificationSale`, `certificationPremiumPct`, `auditCertificationsNight`, `recordCertificationPractice` across `src/farmbench` (six production sale call sites found; night audit caller found).

## What was explicitly NOT done

- No dispatcher invocation / public-dispatcher probe of any tool (`runtime-probed: none`).
- No `bun test`, no full check chain, no `lat check`, no live model provider.
- No state mutation, no file outside the eight batch output folders was written.

## Cross-checks and conclusions

| Check | Method | Result |
|---|---|---|
| Catalog id/terms unique and loaded | source read of JSON + `definitionsFrom` | source-verified |
| In-year reachability | source arithmetic `2*365 > 365-day` | impossibility proven |
| Fee posts once and is balanced | `postLedgerEntry` debit/credit parity + rejection returns unchanged state | source-verified |
| Premium gated on records | `requireRecords:true` at `certifications.ts:966` | source-verified |
| Premium unreachable in-year | `activeCertifications` empty for `applying` status | source-verified |
| Audit/suspension consequential | fraud fine posting + `adjustReputation`/violation mutation | source-verified |
| Prior reported defects still current | direct symbol re-read | most resolved; reissued horizon finding only |

**Overall verdict:** Not functional in a 365-day run. Technical support partially present; economic result fee-only with zero premium. Every material claim above is labelled source-verified, committed-artifact (dated doc text), runtime-probed (none), or historical (prior report). Source-derived impossibility does not constitute a runtime probe.

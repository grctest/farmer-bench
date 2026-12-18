# Verification record: `eco-biodiversity`

## Persona, frame and evidence labels

- Persona: an AI agent auditing one catalog program through the public tool surface, restricted to `eco-biodiversity` and the systems it directly depends on (shared ecosystem engine, registry/dispatcher, certification habitat gate, compliance Night sweep, NAV/scoring).
- Fixed seed/frame: seed **1**, ruleset **`realism_v1`** (sole published ruleset), default opening scenario, horizon 365 days / 4 phases / 1,460 ticks. Recorded, not executed.
- Runtime probe: **skipped** — no fixed-seed dispatcher probe was authorized. Runtime behavior was **not re-probed**; no `bun test`, no full check chain, no live model provider.
- Labels: **source-verified** for all current claims; **historical** only for the earlier F-01..F-08 report in this folder and the prompt's EB-xx caveats. No **runtime-probed** and no **committed-artifact** claim.

## Method

Source-first static audit: read the permitted design docs (`lat.md/*.md` excluding `tests/**` and `.cache/**`, plus root `README.md` and `CHANGELOG.md`), then re-derived reality from current code. Order: `TOOL_REGISTRY` → `isAgentAdmitted`/`providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → handler → engine mutation → Night caller (`sweepComplianceFilings` → `expireEcosystemRecordsForState`) → observation/alerts → ledger/NAV → invariants. Every named helper was checked for a live caller; advisory-only helpers are labelled as such.

## Source inspected (current)

- `src/farmbench/catalog/data/ecosystem-markets/programs.json:41-57` — `eco-biodiversity` row.
- `src/farmbench/catalog/ecosystem-markets.ts:20-26`, `:30-62` — required practice actions, catalog loader/uniqueness.
- `src/farmbench/engine/ecosystem-markets.ts` — `allocateEcosystemRecordId` `:50-69`; `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` `:76-83`; `ecosystemShortTermProgram` `:104-111`; `ecosystemPracticeEligible` `:143-154`; `ecosystemEnrollmentRecord` `:188-227`; `ecosystemEvidenceValid` `:237-263`; `ecosystemFieldPracticeEligible` `:278-312`; `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` `:324-351`; `ecosystemEvidenceKind` / imagery & soil-test evidence `:360-393`; `ecosystemSettlementOnceKey` `:457-472`; `verifyEcosystemCredits` `:475-519`; `ecosystemEnrollmentRecordForSeason` `:522-529`; `verifyEcosystemCreditsForYear` `:535-626`; `verifyEcosystemCreditsFromState` `:633-744`; `expireEcosystemRecordsForState` `:834-928`; `ecosystemCreditPaymentCents` `:931-939`; `ecosystemNavCents` `:942-951`; `ecosystemPermanenceClawback` / `ecosystemYearsHeld` `:954-1005`.
- `src/farmbench/tools/registry/advanced-systems.ts` — `ecosystemTool` `:307-350`; `enrollEcosystemTool` `:2043-2193`; `verifyEcosystemTool` `:2195-2292`; `settleEcosystemTool` `:2294-2396`; group export `:3077-3104`.
- `src/farmbench/tools/registry/programs.ts` — `enroll_ecosystem_market_season` `:1512-1711`; `cancel_ecosystem_enrollment` `:1712-1838`; `clampEcosystemPercentage` `:469-472`.
- `src/farmbench/tools/registry.ts` — `isAgentAdmitted` `:962-963`; `providerVisibleTools` `:968-969`; `availableToolsForState` `:1054-1088`; `exportToolSchemas` `:1157-1201`.
- `src/farmbench/engine/state/invariants-advanced-systems.ts:1009-1094` — ecosystem invariants.
- `src/farmbench/engine/compliance.ts:316-324` — Night caller.
- `src/farmbench/engine/certifications.ts:399-433`, `:490-516` — habitat/certification overlap.
- `src/farmbench/engine/scoring.ts:279-300`, `:309`, `:820-825`, `:908-909`, `:1433-1438` — NAV fold and alias parity.
- `src/farmbench/engine/observe-alerts.ts:1026-1043`; `src/farmbench/engine/profit-opportunities.ts:360-363`, `:646-647`, `:924-925` — observation and opportunity.
- `src/farmbench/engine/programs.ts:108-115` — `programStackingAllowed` scope (FSA/CRP/disaster only).
- `src/farmbench/engine/verification.ts:599-626` — `evaluatePracticeEvidence`.

## What was confirmed live (source-verified)

- Catalog row, exact-practice eligibility, field/acre gates, 400¢/acre fee posting, state-bound verification evidence, one-year credit issuance, catalog-priced settlement with a field-year once-key, 2× permanence clawback, Night expiry sweep, deadlines/NAV/opportunity reads and ecosystem invariants all have production callers.
- `programStackingAllowed` does **not** govern ecosystem records; the ecosystem guard is `ecosystemStackingConflict` (`programs.ts:108-115`; `ecosystem-markets.ts:324-351`).
- Advisory-only helpers encountered were labelled and not promoted to implemented loops (e.g. the `settlementQuoteCents` fallback is a real NAV input; `get_ecosystem_markets` is a real read, not a shadow registration).

## What was not established

- No 365-day run was re-executed, so terminal-state reachability, repeatability and any profitability claim remain unproven. Technical support and economic viability are reported separately in [README.md](README.md#overall-verdict).
- Dispatcher validation/normalization and idempotency were traced from `invokeTool` guard order in `lat.md/tools.md` and `registry.ts`, not exercised by a probe.
- The certification premium interaction was traced by symbol (`certificationHabitatWorkRecorded` → `certificationPracticeReady` → `resolveCertificationSale`), not exercised end to end.

## Historical leads re-checked

Earlier findings F-01..F-08 and the prompt's EB-01..EB-12 caveats were re-derived from current source only. Five items are resolved (README "Resolved since prior audit"); the seven currently open findings and their exact fixes are in [findings-and-fixes.md](findings-and-fixes.md). No prior text was used to assert current status.

## Limits

- Source-only: a defect or impossibility can be established, but runtime success cannot be claimed.
- No source, test, catalog, config or `lat.md` files were modified; only the eight report files in this folder were written.

# Stage 6 — Force majeure

The persona must be able to file a claim with evidence, see it denied without evidence, and observe a changed outcome. Current source makes the claim reachable and state-gated, but the "evidence" is caller-supplied tick arithmetic and the granted claim moves no money.

## What works

- A production writer now exists: `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts:741-789`) calls `fileForceMajeureRecord` (`src/farmbench/engine/marketing-contracts.ts:185-247`), which validates inputs (`:195-208`), gates on `forceMajeureEligible` (`:209-214`; helper at `src/farmbench/engine/programs.ts:39-44`), reuses `forceMajeureClaimStatus` (`:216-226`) and writes `state.forceMajeure` plus a `FORCE_MAJEURE_FILED` notice (`:227-246`). This closes the v1 "no writer" dead seam.
- `claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1177-1268`) reads only state-derived signals — `state.forceMajeure`, `SAFETY_INSPECTION_DONE` notices/applications and `zeroTicks >= windowTicks` (`:1206-1220`) — and lists caller booleans in `ignoredArgs` (`:1203-1205,1229,1263`). A denied claim returns `CLAIM_DENIED` with a readable `status` and `detail` (`:1221-1231`).
- A granted claim writes a distinct `relieved` status through `relievedForwardTerms` (`:1233-1243`; `src/farmbench/engine/marketing-plan.ts:533-536`, validated by `isExcusedContractStatus` at `src/farmbench/engine/info-state.ts:161-166`) and posts `FORCE_MAJEURE_RELIEF` (`:1253-1256`).
- `get_force_majeure` (`compliance.ts:682-736`) is state-derived and agrees with the claim helper (`:708-712`). Night waivers read the same state (`market-system.ts:448-469`; `finance/tax-audit-night.ts:31,77,94`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]

## What is broken or missing for an AI agent

- **Critical chain weakness:** the filing tool takes `zeroTrafficabilityTicks` and `windowTicks` directly from caller arguments (`compliance.ts:752-756,777-784`). `fileForceMajeureRecord` only checks safe integers and `windowTicks >= 1` (`marketing-contracts.ts:195-199`); `forceMajeureEligible` is just `zeroTicks > 0 && reportFiled` (`programs.ts:39-44`). There is no state-derived producer of zero-trafficability ticks: across `src/` the only other occurrence is descriptive config `calibrated-weather.ts:300 zeroTrafficabilityDays: [14,21]`. An agent can pass `zeroTrafficabilityTicks: 999, windowTicks: 1` with any evidence string and obtain relief.
- The second evidence source is unwired: `completeSafetyInspection` (`src/farmbench/engine/safety.ts:260-291`) is the only producer of `SAFETY_INSPECTION_DONE` and has no production caller (only `tests/unit/engine/safety-waste-depth.test.ts:104-133`).
- Relief itself has no cash, receivable or NAV effect: the grant branch (`:1244-1265`) only replaces the contract and appends a notice; `settlementCents` is not touched. [[lat.md/finance#Ledger]]
- The filing tool maps `EVIDENCE_MISSING` to `VALIDATION_ERROR` (`compliance.ts:785-787`), so a caller cannot distinguish "no evidence" from malformed arguments by code alone.

## How to fix

1. Derive zero-trafficability ticks from field/weather state (e.g. count nightly `isTrafficable === false` ticks in the scheduler or a filing tool that scans state), and reject caller-supplied tick counts into `ignoredArgs`.
2. Wire `scheduleSafetyInspection`/`completeSafetyInspection` to a public tool so inspector sign-off is reachable without state injection.
3. Give a granted claim an explicit settlement outcome (a priced waiver/receivable reconciliation) and keep the distinct `relieved` status for observability; preserve `CLAIM_DENIED` as a separate code from validation errors.

## Evidence

`compliance.ts:682-789`; `marketing-contracts.ts:185-247,1405-1430`; `programs.ts:39-47`; `advanced-systems.ts:1177-1268`; `safety.ts:260-291`; `marketing-plan.ts:533-536`; `state/types.ts:400-404`; `tests/unit/engine/p0-contracts-integrity.test.ts:308-367`, `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:254-291`. Source-verified; `--seed 1` probe unavailable (EIO). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]

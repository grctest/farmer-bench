# Findings and fixes — `eco-carbon-cover`

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default farm with a filed `plant` operation on a corn field, 365-day horizon; no runtime success claimed.

## EC-01 — No duplicate per-field/season enrollment guard; caller chooses record id [High]

- **Evidence**: `tools/registry/programs.ts#enroll_ecosystem_market_season:823–901` appends a new `EcosystemMarketRecordState` on every successful call. It accepts `recordId` from the caller (line 824–826) and never checks for an existing record with the same `fieldId`, `programId` and `startedYearIndex`.
- **Impact**: an agent (or a retry) can enroll the same field/season repeatedly, paying multiple registry fees and creating multiple verification/settlement claims for one practice. This violates the one-enrollment-per-field-season contract and is economically exploitable.
- **Exact fix**: in `tools/registry/programs.ts#enroll_ecosystem_market_season`, reject with `ALREADY_ENROLLED` when an active record matches field+program+year, and derive `recordId` as `ECO-<year>-<day>-<fieldId>` rather than accepting caller input.
- **Positive regression**: a second enrollment of the same field/season returns `ALREADY_ENROLLED` with unchanged cash and records; a different field succeeds.
- **Negative regression**: a cancelled record can be re-enrolled with a deterministic unique id and one fee.

## EC-02 — Clawback is a fine only and permanence mismatches the season contract [Medium]

- **Evidence**: `engine/ecosystem-markets.ts#ecosystemPermanenceClawback:595–607` returns `paid × 2` whenever `yearsHeld < permanenceYears` (catalog `permanence_years:10`). `tools/registry/programs.ts:960–995` posts that amount as a `fines` debit / `cash` credit but never reverses the earlier `other_income` payment (`tools/registry/advanced-systems.ts:1634–1659`). The one-season option (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`, ecosystem-markets.ts:22) guarantees any in-season cancellation breaches permanence.
- **Impact**: the economic result of cancellation is a double charge with no explicit income reversal, and the short-term contract cannot satisfy permanence — a materially misleading economic path.
- **Exact fix**: in `cancel_ecosystem_enrollment`, additionally post an `other_income` debit / `cash` credit reversal of the verified payment when it was settled, and publish `clawbackCents` in the enrollment response so the agent can price the risk.
- **Positive regression**: a cancelled verified record reverses its payment, posts the published clawback and leaves no stranded income.
- **Negative regression**: a record held beyond full permanence years has zero clawback and unchanged payment.

## EC-03 — No verification deadline in the readout [Medium]

- **Evidence**: `enroll_ecosystem_market_season` returns `record`, `feeCents`, `contractYears` only (`programs.ts:895–901`); `verify_ecosystem_credits` returns `record`, `accepted`, `reasons` (`advanced-systems.ts:1583–1588`). Neither discloses a verification due day, and no `buildObservation` deadline row is derived from ecosystem records.
- **Impact**: an agent cannot see when verification/settlement must occur within the 365-day horizon — hidden timing state.
- **Exact fix**: add `verificationDueDay` (e.g., `endsDay - 30`) to both tool responses and emit an ecosystem deadline in `engine/observe.ts#buildObservation` with `enablingTool:'verify_ecosystem_credits'`.
- **Positive regression**: the status readout shows the due day and the agent verifies before settlement.
- **Negative regression**: an expired unverified record produces a notice rather than silently losing its credit value.

## EC-04 — Enrollment tool citation is stale [Low]

- **Evidence**: the prompt cites `tools/registry/advanced-systems.ts#advancedSystemsToolEntries` for enrollment; actual enrollment/cancel entries live in `tools/registry/programs.ts#programsToolEntries` (orders 24.4/24.5), while `advancedSystemsToolEntries` owns verify/settle (orders 124/125).
- **Impact**: an auditor using the cited symbol may miss the real enrollment handler and its missing guard.
- **Exact fix**: documentation-only — correct the citation in the prompt/`lat.md` to `programsToolEntries` for enrollment/cancel.
- **Positive regression**: following the corrected citation reaches the duplicate guard after EC-01 is fixed.
- **Negative regression**: an unknown program id still returns `UNKNOWN_PROGRAM` from the catalog lookup.

## Verified-correct boundaries (not findings)

- `ecosystemPracticeEligible` and `ecosystemFieldPracticeEligible` are state-bound (`ecosystem-markets.ts:89/211`).
- `verifyEcosystemCreditsFromState` rejects hand-built evidence via operations-log matching (`ecosystem-markets.ts:174–200, 336–388`).
- `ecosystemCreditPaymentCents` is catalog-derived and `settle_ecosystem_credits` has no price argument.
- Once-only settlement is enforced by the `credits settled` note at both tool and Night paths.
- No runtime probe or second-season replay was executed; economic outcomes are **not verifiable**.

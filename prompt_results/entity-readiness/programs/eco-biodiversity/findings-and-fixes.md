# Findings and fixes: `eco-biodiversity`

Evidence: **source-verified**. No runtime probe was run (`bun test`, check chain, dispatcher probe and live model provider were all excluded). §"Resolved since prior audit" is in [README.md](README.md); the earlier F-01..F-08 text in this folder and the prompt's EB-xx caveats are treated as historical leads only.

Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Open findings

### F-01 (High) — In-season enrollment converts the 5-year contract and 5-year permanence into 1 year

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemShortTermProgram` (`:104-111`), `#ecosystemEnrollmentRecord` (`:199-226`, especially `:225`), `#ecosystemEnrollmentRecordForSeason` (`:521-529`); `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (`:1515`, `:1539`, `:1627-1643`).
- **Why it matters:** the catalog row is five years for both contract and permanence, and the prompt's stage-3 contract requires the season enrollment to persist a five-year term. Current code stores `contractYears: 1`, `termYears: 1` and `permanenceYears: Math.min(5, 1) = 1`, so the 2× permanence clawback stops binding after one year on the tool that makes settlement reachable in-season.
- **Exact fix:** in `ecosystemEnrollmentRecord`, set `permanenceYears: input.program.permanence_years` (and `termYears: input.program.contract_years`) so the short-term derivation cannot dilute them; keep the one-year value only in a new `settlementWindowYears`/credit-issuance field used by `verifyEcosystemCreditsForYear` (which already issues `years = 1`). Alternatively, have `ecosystemShortTermProgram` override a `creditIssuanceYears` field rather than `contract_years`. Update the `enroll_ecosystem_market_season` description accordingly.
- **Positive regression:** enroll `eco-biodiversity` via `enroll_ecosystem_market_season`; the returned record has `contractYears/termYears = 5` (or a published 5-year `permanenceYears`) and a one-year credit-issuance window; a same-year verification still issues exactly 1 `habitat-acre-year`.
- **Negative regression:** cancel that record one day after settlement; `ecosystemPermanenceClawback` still returns `clawbackCents = paid × 2` with `reason: 'permanence_breach'` and status `cancelled`, and `cancel_ecosystem_enrollment` posts the 2× fine.

### F-03 (High) — Remote-sensing evidence is advisory, not a gate

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:582-625`, advisory branch `:595-598`, uncertainty floor `:604-609`), `#verifyEcosystemCreditsFromState` (`:716-743`), `#ecosystemImageryEvidence` (`:382-393`), `#ecosystemEvidenceKind` (`:360-366`); `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool` (`:2195-2292`).
- **Why it matters:** `eco-biodiversity` declares `measurement: remote_sensing` and `verification: third_party`, but a missing current-year, unexpired imagery order only raises `measurementUncertaintyPct` by 5 and sets `measurementAdvisory: true`; verification still returns `status: 'verified'`. The declared measurement method is dead as a requirement, so a paper claim can earn a biodiversity credit (compliance gap + materially misleading capability).
- **Exact fix:** in `verifyEcosystemCreditsForYear`, when `ecosystemEvidenceKind(program) === 'remote_sensing'` and `ecosystemImageryEvidence(state, claimFieldId) === undefined`, return `{...record, status: 'rejected', creditsIssued: 0, rejectionReason: 'missing_remote_sensing'}` before calling `verifyEcosystemCredits`. Keep the current advisory/5-point branch only for programs whose measurement is not `remote_sensing`, and surface `missing_remote_sensing` in `verifyEcosystemCreditsFromState.reasons`.
- **Positive regression:** with a fresh current-year imagery order on the field plus filed `plant`/`terminate` work, `verify_ecosystem_credits` returns `OK`, `status: 'verified'`, no `measurementAdvisory`.
- **Negative regression:** identical claim with no imagery order is `REJECTED`, `rejectionReason: 'missing_remote_sensing'`, `creditsIssued: 0`, and no `settlementQuoteCents` is fixed.

### F-07 (High) — One habitat acre backs both pollinator-friendly certification and a biodiversity credit

- **Where:** `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` (`:399-433`, especially `:403-419`); `#certificationPracticeReady` pollinator branch (`:490-516`); premium path `certificationPremiumPct` / `resolveCertificationSale`; `src/farmbench/engine/ecosystem-markets.ts` record statuses (`ecosystemRecordActive` `:314-321`).
- **Why it matters:** any pending/enrolled/verified ecosystem record whose `practice` includes `habitat` (i.e. `habitat_strip`) on an eligible crop field satisfies the pollinator certification practice gate, while the same record earns a `habitat-acre-year` credit paid separately at 2,200¢. The prompt explicitly names this as EB-07.
- **Exact fix:** in `certificationHabitatWorkRecorded`, skip ecosystem records that are `verified`/settled under a biodiversity (or any credit-paying) program — require the field's habitat work to be evidenced by the operations-log branch (`entry.action` contains `habitat`, agent-filed) or by non-credited records; or, in `certificationPracticeReady`, subtract `sum(record.acres)` of credited habitat records from the qualifying habitat acreage and refuse the gate when the remainder is zero. Use `ecosystemCreditsSettled` and the catalog `kind` to identify credited acres.
- **Positive regression:** a field with filed habitat work and no ecosystem credit still passes the `pollinator_friendly` practice gate and can earn the certification premium.
- **Negative regression:** the same field after a `verified`/settled `eco-biodiversity` credit no longer satisfies `pollinator_friendly` on that record alone; `resolveCertificationSale` does not pay a premium attributable to the credited acre.

### F-05 (Medium) — Caller-declared measurement uncertainty

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (`:2117-2125`, un-clamped `numberArg`); `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (`:1636-1642`, `clampEcosystemPercentage` `:469-472`); `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (`:221-224`), `#verifyEcosystemCreditsForYear` (`:604-609`, `:721`).
- **Why it matters:** the program is `provenance: {source: 'estimate', confidence: 'low'}` (`programs.json:53-56`), yet the caller chooses `measurementUncertaintyPct`; declaring 0 removes the haircut and inflates credits/payment. Clamping to [0,100] prevents a crash but not the economic exploit.
- **Exact fix:** derive uncertainty in `ecosystemEnrollmentRecord` from a published catalog/evidence-quality default (e.g. a `defaultUncertaintyPct` keyed by `program.provenance.confidence` and `program.measurement`), ignore `input.measurementUncertaintyPct`, and echo the caller value in `ignoredArgs` on both enrollment tools. `verifyEcosystemCreditsForYear` should use the record's derived value (and the imagery/soil-test evidence quality) rather than a caller-supplied override.
- **Positive regression:** enrollment of `eco-biodiversity` uses the published default uncertainty; issued credits and `settlementQuoteCents` reflect that default.
- **Negative regression:** a caller supplies `measurementUncertaintyPct: 0`; credits are unchanged and the value appears in `ignoredArgs`.

### F-06 (Medium) — Overlapping records and no duplicate/stacking guard on the full enrollment tool

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` and `#ecosystemEnrollmentDuplicate` (`:324-351`, `startedYearIndex === yearIndex`); `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (`:2087-2105` — no duplicate/stacking check); guarded only in `programs.ts#enroll_ecosystem_market_season` (`:1573-1622`).
- **Why it matters:** a 5-year record started in year 0 and a season record started in year 1 on the same field both match "active" in year 1 but neither sees the other through the start-year key; both can be `verified` in year 1. The field-year once-key prevents a second cash payment, but the farm holds two verified records and the unsettled-credit NAV can count the same acre-year twice. The full enrollment tool also permits a duplicate enrollment outright.
- **Exact fix:** change both guards to test coverage overlap (`record.startedYearIndex <= yearIndex && (record.endsYearIndex ?? Infinity) >= yearIndex`, using `ecosystemRecordExpired`) with field equality, and add the same `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict` checks to `enroll_ecosystem_market` before the fee posts. Keep the guard state-derived so a caller cannot forge `fieldId`.
- **Positive regression:** a second enrollment on a field already covered by an active multi-year record returns `PROGRAM_CONFLICT` (or `ALREADY_ENROLLED`) with no fee and no new record; a different field or a later non-overlapping year still enrolls.
- **Negative regression:** after two overlapping records are injected into state, `verify_ecosystem_credits` on the second returns `PROGRAM_CONFLICT` with `rejectionReason: 'PROGRAM_CONFLICT'` and `creditsIssued: 0`.

### F-08 (Medium) — NAV subtracts the registry fee twice

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (`:942-951`); `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` (`:279-300`), `defaultPricers.ecosystemCredits` (`:309`), NAV assembly (`:820-825`, `:908-909`).
- **Why it matters:** the 400¢/acre fee is a real cash outflow at enrollment (`professional_fees`/`cash`), so cash already reflects it. The unsettled-credit bucket returns `payment - registryFee`, charging the fee a second time; NAV is 400¢ lower per acre before settlement and jumps by the fee when the credit settles.
- **Exact fix:** make `ecosystemNavCents` return the full verified-unsettled payment (drop the `- registryFeeCents` term); if a separate fee-expense bucket is desired, keep it out of the asset pricer because cash already carries it. Apply the same change to the `scoring.ts` fallback (`:285-299`) so catalog-priced and quote-fallback paths agree; keep settled records at zero.
- **Positive regression:** after enrollment + verification but before settlement, NAV increases by the quote (2,200¢/acre) and the `get_ecosystem_markets` `navCents` matches; after settlement, cash increases by the quote and the NAV credit bucket goes to zero without a fee-sized discontinuity.
- **Negative regression:** a settled record contributes zero to both NAV paths; no negative `ecosystemCredits` bucket is produced.

### F-10 (Low) — `habitat_strip` requires a filed `terminate` action

- **Where:** `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (`:20-26`, `habitat_strip: ['plant','terminate']`); `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (`:599-626`), requiring every action in `requiredActions`.
- **Why it matters:** a standing five-year habitat strip must show a `terminate` operation on the field to verify — semantically the opposite of permanence. An agent that plants and maintains habitat but never files `terminate` is rejected with `missing_practice_action:terminate`, a material but local friction/drift.
- **Exact fix:** change `habitat_strip` to `['plant']` (or `['plant','monitor']` with a matching operations-log vocabulary) and document the habitat-work obligation in `lat.md/marketing-channels.md#Ecosystem markets`; do not touch the engine evidence checker, which already enforces whatever the catalog publishes.
- **Positive regression:** a field with a filed `plant` (and no `terminate`) habitat action verifies under `eco-biodiversity` when other evidence gates pass.
- **Negative regression:** a bare claim with no filed field work still fails with `no_filed_practice:habitat_strip`.

## Resolved since prior audit (not open)

See [README.md](README.md#resolved-since-prior-audit): prior F-02 duplicate-id invariant crash, F-04 record-status gate, prior F-06 same-field-year double payment, hand-built `practiceVerified`/`loggedActions`/caller-price substitution, and state-bound habitat evidence are all resolved in current source. Out-of-entity FSA/CRP items in the prompt's resolved list were not re-audited.

## Severity tally

Critical 0 · High 3 (F-01, F-03, F-07) · Medium 3 (F-05, F-06, F-08) · Low 1 (F-10). Total open: 7.

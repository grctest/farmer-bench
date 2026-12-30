# Stage 5 — Reachability and second season

## Scope

`programsToolEntries` exposes enrollment and verification with enabling tools
and deadlines; a second season re-enrolls without carrying payment forward.

## Verdict

**Reachable at source level, with Medium observability and validation defects.**
All six tools are registered, provider-visible and admitted in every phase with
no domain prerequisite. Program discovery and prices are in the observation
catalogue. Record-level next-step guidance is wrong (always points at
`settle_ecosystem_credits`) and the season enrollment path has an undocumented
ordering requirement. A second season re-enrolls with a new start year.

## Evidence matrix

| Gate | Public tool / action | Exact schema keys | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Discover programs | `get_observation` / `get_ecosystem_markets` | none | registry 1; phase `*`; readOnly | n/a | none | n/a | `records` returned verbatim | `catalogues.ecosystemPrograms` (`observe-views.ts:123`) and `ecosystem` slice (`:2673`) | none | `observe.ts:558` | source-verified |
| Season enrollment | `enroll_ecosystem_market_season` | `programId`, `field_id`, `crop_id`, `practice`, `acres`, `recordId`, `measurementUncertaintyPct` | registry 1; phase `M/A/E` | `programs.ts:1518` | `ecosystemEnrollmentRecordForSeason` (`:638`), `ecosystemFieldPracticeEligible`, `ecosystemEnrollmentGuards` | n/a | record in `state.ecosystemMarkets` + `nextRecordSequence` | return `data.record`; `contractYears:1` | registry fee `professional_fees`/`cash` | `programs.ts:1518–1699` | source-verified |
| Annual enrollment | `enroll_ecosystem_market` | `program_id`, `field_id`, `crop_id`, `practice`, `acres`, `logged_actions`, `recordId`, `measurementUncertaintyPct` | registry 1; phase `*` | `advanced-systems.ts:2089` | `ecosystemEnrollmentRecord` (`:188`) + guards | n/a | same | `pendingEvidence` for missing practice; `ignoredArgs` | registry fee | `advanced-systems.ts:2089–2294` | source-verified |
| Verify | `verify_ecosystem_credits` | `recordId` (required), `field_id`, `loggedActions`, `practice` | registry 1; phase `*` | `advanced-systems.ts:2299` | `verifyEcosystemCreditsFromState` | explicit | status/credits/last-verification fields | `REJECTED` with reasons | none (NAV only) | `advanced-systems.ts:2299–2396` | source-verified |
| Settle | `settle_ecosystem_credits` | `record_id` | registry 1; phase `*` | `advanced-systems.ts:2398` | once-key ledger posting + marker | Night auto-settle as fallback | `settledYearIndex`/`settledDay` | `OK` paymentCents | `cash`/`other_income` | `advanced-systems.ts:2398–2505` | source-verified |
| Cancel | `cancel_ecosystem_enrollment` | `record_id`, `programId`, `reversal_pct` | registry 1; phase `M/A/E` | `programs.ts:1701` | clawback + status cancelled | n/a | marker | `clawbackCents` | fines/cash/AP | `programs.ts:1701–1820` | source-verified |
| Deadlines | `namedDeadlines` | n/a | observation | n/a | `ecosystem_contract_end` for every non-expired/non-cancelled record (`observe-alerts.ts:1256–1275`) | n/a | reads `endsYearIndex`/`endsDay` | deadline with `enablingTool: settle_ecosystem_credits` | n/a | `observe-alerts.ts:1256` | source-verified |
| Second season | both enroll tools | same | same | same | `ecosystemStackingConflict`/`ecosystemEnrollmentDuplicate` compare `startedYearIndex === yearIndex` | n/a | new `startedYearIndex = clock.yearIndex` | allowed | new fee, new once-key | `ecosystem-markets.ts:398–470` | source-verified |

## Full trace

1. **Exposure.** `providerVisibleTools` returns six ecosystem tools, each a
   single registry entry with no `placeholder`, no `agentSafe:false`, and no
   `available`/`prerequisite` predicate (`registry.ts:1006`, `:1092`).
   `programsToolEntries` holds the season enrollment and cancel tools; the
   annual enrollment, verify, settle and read live in `advancedSystemsToolEntries`.
   The prompt's expectation that `programsToolEntries` itself exposes
   verification does not match the current module split, but the capability is
   exposed through the registry.
2. **Discovery and prerequisites.** `get_observation` carries the full program
   catalogue (id, practice, eligible crops, credit rate, price, fee,
   `enablingTool: enroll_ecosystem_market`). A season enrollment is refused
   unless the practice is already backed by a completed work order and an
   agent-filed log (F10). The annual tool does not require that ordering; the
   agent can enroll first and perform the practice before verifying.
3. **Verification.** The verify tool binds `field_id`/`loggedActions` to the
   operations log; see stage 2. It is admitted in all phases with only
   `recordId` required in the schema.
4. **Settlement and deadline.** `settle_ecosystem_credits` is the explicit
   cash path; both Night sweeps auto-settle at term end. `namedDeadlines`
   surfaces `ecosystem_contract_end` for every active/rejected record, always
   pointing at `settle_ecosystem_credits` even when the record is not verified
   (F3).
5. **Second season.** Enrollment records carry `startedYearIndex`; the guards
   scope duplicates/stacking to the current start year, so a year-1 enrollment
   creates a new record with a new id and fee and receives its own settlement
   once-key. Old settled records remain excluded from NAV. Cross-year overlap
   is not guarded (F5).

## Gaps

- **F3 (Medium):** record-level `enablingTool` in the observation slice and in
  `namedDeadlines` is unconditionally `settle_ecosystem_credits`; for
  `enrolled`/`pending`/`rejected` records the next step is verify or re-enroll,
  and the suggested tool returns `NOT_VERIFIED`. Required practice actions are
  also never disclosed; only an attempted verify returns
  `missing_practice_action:*`.
- **F4 (Medium):** the annual enrollment handler filters eligibility reasons
  down to `no_field`/`unknown_field`, so `acres_exceed_field` and missing
  practice become `pendingEvidence` and the record is created and charged; it
  can never verify. The season handler refuses all eligibility failures.
- **F10 (Low):** the season enrollment requires practice evidence before
  enrollment (`eligibility.ok`), while the annual path does not; the 365-day
  catalogue's `enablingTool` points at the annual tool and neither description
  documents the season ordering.
- **F5 (Medium):** a second season can overlap an active prior-year record and
  both can verify/settle in the same year.

## Confidence

`source-verified` for registration, phases, schemas, handler wiring and
deadline/observation outputs. Fixed-seed 365-day terminal-state reachability
was not runtime-probed.

# Stage 2 — Eligibility and enrolment (`arc_plc`)

**Verdict: Partially functional.** `apply_grant` writes a real, state-gated ARC/PLC election during the signup window, and a rejected enrolment posts nothing. The gate uses a cash-backed AGI proxy (FA-07), masks non-conservation reasons as `PROGRAM_CONFLICT` (FA-08), and the crop list is hard-coded (FA-05). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `fsaEligibility` is called from the registry tool path | `tools/registry/programs.ts#apply_grant:1244-1255` (and engine `#fsaEligibilityForState:1068-1085` at payment) | source-verified | Executed |
| AGI ceiling and payment limit gate enrolment | `programs.ts#fsaEligibility:361-381`; registry `:1250-1255` | source-verified | Effective (proxy FA-07) |
| Rejected enrolment posts nothing | `apply_grant` returns `{state, code}` unchanged at `:1256-1273,1287-1292,1317-1327` | source-verified | pass |
| Signup window enforced, caller deadline args ignored | `apply_grant:1177-1209`; `ignoredDeadlineArgs:1182-1188`; `ignoredArgs` in responses `:1204-1206,1269-1271` | source-verified | pass |
| Recorded election day recovered from state | `programs.ts#fsaElectionDayFor:146-185`; consumed at registry `:1230-1232` and `fsa.ts:87-92` | source-verified | pass (resolved since prior audit) |
| One ARC/PLC election per crop until replaced; ARC vs PLC on same crop conflicts | `apply_grant:1275-1296`; `programs.ts#programStackingConflict:78-105` | source-verified | pass |
| Non-conservation ineligibility returns generic `PROGRAM_CONFLICT` | `apply_grant:1256-1273` | source-verified | **fail (FA-08)** |
| AGI basis falls back to cash | `programs.ts#fsaEligibilityForState:1078-1081`; registry `#fsaAdjustedGrossIncomeCents:461-466` | source-verified | **fail (FA-07)** |
| Only corn/soybean/winter_wheat can be elected though oats has a reference price | registry `:1170-1176`; `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS:278-283` | source-verified | **fail (FA-05)** |

## Complete trace

- **Public tool / action & exact schema.** `apply_grant` (`tools/registry/programs.ts:506-515`: name `apply_grant`, domain `programs`, action `apply`, phase `M/A/E`, schema `schemaWithExtraArgs('apply_grant','programs',{approved:boolean,strict:boolean})`). Handler reads `programId`, `answers.election`, `answers.crop`, optional `answers.filedAcres` / `input.filedAcres`, and `answers.deadlineDay`/`enrolledDay`/`filingDay` as ignored (`:1160-1188,1210-1229`).
- **Registration / availability predicate.** Single registration in `programsToolEntries:502+`; no `available`/`prerequisite` gate. `registry.ts#TOOL_REGISTRY:844`, `#providerVisibleTools:968`, `#availableToolsForState:1054` expose it in morning/afternoon/evening. `finance` domain dry-run wrapping does not apply (programs domain).
- **Handler.** `apply_grant.invoke` (`:516-1380`):
  - `programId === 'crp'` → `UNSUPPORTED` with `enrollingTool:'enroll_crp'` and eligible parcels (`:520-544`).
  - `programId === 'arc_plc'` → canonicalise crop with `fsaCropKey` (`:1162`), validate election in {ARC,PLC} (`:1163-1169`), validate crop against the hard-coded list (`:1170-1176`), compute `programYearIndex` via `fsaProgramYearIndexFor` (`:1177-1181`), enforce `fsaElectionDeadlineFor` (`:1189-1209`), read state-derived `filedAcres`/report day (`:1210-1243`), run `fsaEligibility` (`:1244-1255`), check stacking (`:1275-1292`), then write election and election-day markers (`:1293-1305`) and, if filed acres were supplied, dated acreage + compliance markers (`:1306-1350+`).
- **Engine mutation.** Persists `arc_plc:<election>:<crop>` and `fsa_election_day:<year>:<crop>:<day>` in `programsState.applications` (`:1293-1305`), replacing any prior same-crop election (`:1276-1296`). No cash/ledger entry at enrolment.
- **Scheduler / Night caller.** None at enrolment; the marker is read by `postFsaArcPlc` at Night (Stage 5).
- **Persisted state & invariants.** `programsState.applications` string markers; `NON_PROGRAM_PREFIXES:196-208` keeps bookkeeping keys out of stacking checks. No FSA-specific invariant; generic ledger uniqueness does not apply (no posting).
- **Observation / alert.** `get_programs` discloses the election only after one exists (FA-03); `observe-alerts.ts:998-1012` emits the election deadline only after enrolment (FA-06); `fsaPaymentReadout` reports `enrolledDay` and `signupWindowEnforced` (`fsa.ts:87-96,137-140`).
- **Ledger / NAV settlement.** None at enrolment — explicitly posts nothing on rejection (`:1256-1273`).
- **Exact source symbols.** `tools/registry/programs.ts#apply_grant`, `#fsaAdjustedGrossIncomeCents`; `engine/programs.ts#fsaEligibility`, `#fsaEligibilityForState`, `#fsaElectionDayFor`, `#fsaProgramYearIndexFor`, `#programStackingAllowed`; `engine/calibrated-finance.ts#fsaElectionDeadlineFor`, `#fsaSignupOpen`.
- **Evidence class.** Source-verified; no committed-artifact or runtime evidence used for behavior.

## Gates

- **Exposed / Reachable:** pass — single registration, provider-visible, no hidden prerequisite; deadline caller overrides are echoed as ignored.
- **Executed:** pass — handler mutates `programsState.applications` on success and returns unchanged state on rejection.
- **Effective:** partial — election is persisted and consequential at Night, but AGI uses a proxy and the crop set is narrower than the published price table.
- **Observable / recoverable:** partial — specific `DEADLINE_PASSED` path exists, but ineligibility is masked (FA-08) and no pre-enrolment eligibility is shown (FA-03).
- **Settled / durable:** pass at this stage (no money moves).
- **Repeatable / economical:** not verifiable (no run).

Open findings: FA-05 (Low), FA-07 (Low), FA-08 (Low). Cross-stage: FA-03, FA-06.

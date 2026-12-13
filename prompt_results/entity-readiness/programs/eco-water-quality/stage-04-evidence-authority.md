# Stage 4 - Evidence authority (`eco-water-quality`)

Whether verification derives from a persisted soil-test record and rejects
hand-built `practiceVerified` or `loggedActions` flags. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `verify_ecosystem_credits` (`ecosystem_markets`, phase `*`) | `advanced-systems.ts:2049-2129` | source-verified |
| Schema | `recordId` required; `fieldId`/`field_id`, `loggedActions`, `practice` optional | `advanced-systems.ts:2060-2071` | source-verified |
| `practiceVerified` argument | not in the schema; set internally after evidence checks | `ecosystem-markets.ts:551-560` | source-verified |
| State-backed verifier | `verifyEcosystemCreditsFromState` | `ecosystem-markets.ts:501-579` |
| Soil-test evidence | current-year, result-available soil test on the field | `ecosystem-markets.ts:332-343`, `:450-462`; `soil-test.ts#filedSoilTestForYear` (`:451-462`) | source-verified |
| Missing soil test | rejected `missing_soil_test` | `ecosystem-markets.ts:451-462` | source-verified |
| Soil test tool | `soil_test` (`field_work`, phase `*`), $15/composite, results after 1-3 business days | `registry/field-work.ts:1032-1180`; `soil-test.ts#soilTestResultAvailable` (`:440-450`) | source-verified |
| Log evidence binding | every caller action must match an agent-filed log entry on the field | `ecosystem-markets.ts#ecosystemEvidenceValid` (`:201-227`) | source-verified |
| Required action | `fertilize` for `nutrient_management` | `catalog/ecosystem-markets.ts:20-24` | source-verified |
| Log author | `file_log_entry` writes free-text agent entries with an optional work-order binding | `registry/records.ts:24-63`; `operations-log.ts#fileOperationsLog` (`:192-258`) | source-verified |
| Record status gate | none | `ecosystem-markets.ts:422-494`, `:501-579` | source-verified |
| Once-per-record-year gate | `lastVerificationYearIndex` | `ecosystem-markets.ts:467-469` | source-verified |

## Trace

The verify tool cannot receive a `practiceVerified` flag: the schema has no
such key, and the engine sets it true only after `ecosystemEvidenceValid`
resolves the caller's `loggedActions` against the persisted operations log and
`ecosystemFieldPracticeEligible` re-checks the field.

For this program (`measurement: soil_test`) the verifier additionally demands a
current-year soil test whose seeded 1-3 business-day turnaround has completed.
That is a genuine state-backed evidence requirement, reachable through the live
`soil_test` tool at 1,500c per composite. No soil test id is accepted from the
caller; the engine reads the field's own soil-test records.

The remaining softness is the log: entries are agent-authored free text, so
"state-backed evidence" means the agent previously recorded the action, not
that the nutrient-management work happened. That is the documented logbook
design, not a hidden caller flag.

As in the carbon audit, verification never checks the record status, so a
cancelled or expired record can be re-verified in a later year (EW-03).

## Gate classification

- **Executed: pass** - real evidence resolution including soil-test availability.
- **Effective: pass with note** - evidence is persisted state; its author is the agent.
- **Observable: pass** - missing soil test and invalid evidence have distinct reasons.

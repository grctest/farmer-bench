# Stage 4 - Evidence authority (`eco-biodiversity`)

Whether verification derives from persisted remote-sensing evidence and
rejects hand-built `practiceVerified` or `loggedActions` flags. Evidence setup:
seed 42, ruleset `standard`, opening scenario "standard diversified farm",
horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `verify_ecosystem_credits` (`ecosystem_markets`, `*`) | `advanced-systems.ts:2049-2129` | source-verified |
| Schema | `recordId` required; `fieldId`/`field_id`, `loggedActions`, `practice` optional | `advanced-systems.ts:2060-2071` | source-verified |
| `practiceVerified` argument | not in the schema; set internally | `ecosystem-markets.ts:551-560` | source-verified |
| State-backed verifier | `verifyEcosystemCreditsFromState` | `ecosystem-markets.ts:501-579` | source-verified |
| Evidence kind for this program | `remote_sensing` | `ecosystem-markets.ts#ecosystemEvidenceKind` (`:324-330`) | source-verified |
| Remote-sensing evidence | fresh, current-year imagery order on the field | `ecosystem-markets.ts#ecosystemImageryEvidence` (`:346-357`); `imagery.ts#imageryFresh` (`:95-101`) | source-verified |
| Missing imagery outcome | **advisory, not a rejection**: uncertainty raised to at least 5 and `measurementAdvisory: true` | `ecosystem-markets.ts:463-477`, `:488` | source-verified |
| Imagery tool | `order_imagery` (`*`), `get_imagery_status` | `registry/imagery.ts:26-55`, `:75+` | source-verified |
| Log evidence binding | each caller action must match an agent-filed log entry on the field | `ecosystem-markets.ts#ecosystemEvidenceValid` (`:201-227`) | source-verified |
| Required actions | `plant` and `terminate` | `catalog/ecosystem-markets.ts:20-24` | source-verified |
| Record status gate | none | `ecosystem-markets.ts:422-494`, `:501-579` | source-verified |
| Once-per-record-year gate | `lastVerificationYearIndex` | `ecosystem-markets.ts:467-469` | source-verified |

## Trace

The verify tool has no `practiceVerified` argument; the engine sets it only
after `ecosystemEvidenceValid` matches the caller's `loggedActions` against the
operations log.

Remote-sensing measurement is weaker than the catalog row suggests. In
`verifyEcosystemCreditsForYear`, when the evidence kind is `remote_sensing`
and no fresh imagery order exists, the verifier does not reject: it marks the
result advisory and applies a 5% uncertainty penalty, then issues credits. The
binding evidence is therefore the agent-written operations log, not the
imagery. An agent can obtain full credits without ever ordering imagery (EB-02).
When imagery does exist, its presence only removes the 5% penalty; it is not
checked to show habitat.

As in the other ecosystem audits, verification never checks the record's
status, so cancelled or expired records can be re-verified in a later year
(EB-04).

## Gate classification

- **Executed: pass** - real evidence resolution.
- **Effective: partial** - remote-sensing evidence is optional.
- **Observable: pass** - `measurement_advisory` and `invalid_evidence` are distinct.

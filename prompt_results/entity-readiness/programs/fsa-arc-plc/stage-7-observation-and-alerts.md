# Stage 7 — Observation and alerts (`arc_plc`)

**Verdict: Partially functional.** `get_programs` and `get_fsa_payment` disclose post-election eligibility, filed acreage, payment estimates, spot-check variance and three dated deadlines with enabling tools. But eligibility/base acres appear only after enrolment, the published constants are never disclosed, `buildObservation` has no FSA slice, the FSA deadline rail is gated on enrolment, and its payment row names a non-payable read tool (`get_programs` itself names `close_program_documents` correctly) (FA-03, FA-06). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `get_programs` discloses eligibility, filed acreage, deadlines and enabling tools | `observe.ts#get_programs:1330-1373` | source-verified | partial |
| `get_programs` only lists crops that already have an election | `observe.ts:1316-1329` | source-verified | **fail (FA-03)** |
| Terms (AGI ceiling, payment limit, base-acre factor) not disclosed | `observe.ts:1378-1410` | source-verified | **fail (FA-03)** |
| `get_fsa_payment` is a non-payable estimate with state-backed readout | `finance.ts#get_fsa_payment:1825-1925` (`payable:false` at `:1883`) | source-verified | pass |
| `fsaPaymentReadout` discloses spot-check variance, benchmark validation, withholding reasons | `fsa.ts#fsaPaymentReadout:69-186` | source-verified | pass |
| `buildObservation` has no FSA eligibility/program slice | `observe.ts#buildObservation:4013+` (no `fsa`/`arc_plc` field; `deadlines` at `:4688`) | source-verified | **fail (FA-06)** |
| FSA deadlines emitted only after an `arc_plc:` application exists | `observe-alerts.ts:998-1012` | source-verified | **fail (FA-06)** |
| Observation rail's payment deadline names `get_fsa_payment` (non-payable) as enabling tool; `get_programs` correctly names `close_program_documents` | `observe-alerts.ts:1012` vs `observe.ts:1357-1361` | source-verified | **fail (FA-06)** |
| Withhold/reject codes are specific and mapped to a tool | `observe-alerts.ts:4449-4450`; `programs.ts` notice codes (Stage 5) | source-verified | pass (except FA-08 masking at enrolment) |

## Complete trace

- **Public tool / action & exact schema.** `get_programs` (`observe.ts:1304-1307`: domain `observe`, action `get_programs`, phase `*`, read-only generated schema with identity/filter keys). `get_fsa_payment` (`finance.ts:1825-1828`: domain `finance`, action `get_fsa`, phase `*`, read-only; keys `programId`, `crop`, `yearIndex`, `spotCheck`). Both are phase `*` and callable in any window.
- **Registration / availability predicate.** Single-registered; phase `*`; no `available`/`prerequisite`. `providerVisibleTools` admits them; read-only schemas are narrowed (`tool-catalog.md:166-168`).
- **Handler.** `get_programs.invoke` (`:1310-1411`): `electionCrops` from `arc_plc:` applications (`:1316-1329`); per crop `fsaEligibilityForState`, `fsaPaymentReadout`, `filedAcreageFor` (`:1331-1345`); deadlines array with `fsa_election` (`fsaElectionDeadlineFor`), `fsa_acreage_report` (137), `fsa_payment` (215) (`:1346-1362`); signup window (`:1363-1367`); enabling tools (`:1368-1372`); CRP row (`:1375-1407`). `get_fsa_payment.invoke` (`:1831-1925`) chooses calculator mode or `arc_plc` mode via `fsaPaymentReadout`, sets `payable:false`, and publishes a receivable valuation.
- **Engine mutation.** None — both are read-only (`state` returned unchanged).
- **Scheduler / Night caller.** None; observations read persisted markers produced by the tools/Night.
- **Persisted state & invariants.** Read-only projection of `programsState`, `programs`, `finance`, `market`, `events`, `extendedSystems.compliance`. `enabling-tool-integrity.ts#validateRegisteredToolReference` checks hint names against provider-visible registry names (`scoring.md:87`), so malformed enabling hints fail closed.
- **Observation / alert.** `observe-alerts.ts:985-1013` computes FSA deadlines but gates all three on prior enrolment (`:998`); its day-215 row names `get_fsa_payment` (`:1012`), while `get_programs` correctly names `close_program_documents` (`observe.ts:1357-1361`). `buildObservation` (`:4013+`) publishes `deadlines: publishedDeadlines` (`:4688`) but no program slice. Withhold codes map to `get_fsa_payment` (`:4449-4450`).
- **Ledger / NAV settlement.** None; `get_fsa_payment` explicitly labels the estimate non-payable, and `fsaReceivableValuation` is an advisory haircut (`programs.ts:456-487`).
- **Exact source symbols.** `observe.ts#get_programs`, `#buildObservation`; `finance.ts#get_fsa_payment`; `fsa.ts#fsaPaymentReadout`; `observe-alerts.ts#namedDeadlineObservation` region `:985-1013`; `programs.ts#fsaReceivableValuation`; `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Evidence class.** Source-verified throughout.

## Gates

- **Exposed / Reachable:** pass — both reads are phase `*`, single-registered and predicate-free.
- **Executed:** pass — handlers compute from persisted truth.
- **Effective:** partial — post-election disclosure is accurate, but pre-election eligibility/terms and `buildObservation` are missing.
- **Observable and recoverable:** partial — specific deadlines and codes exist, but they are hidden until enrolment (FA-06) and constants are never shown (FA-03); enrolment rejection masking (FA-08) is cross-stage.
- **Settled / durable:** not applicable (read-only).
- **Repeatable / economical:** not verifiable (no run).

Open findings: FA-03 (Medium), FA-06 (Medium), FA-07 (Low, basis disclosure), FA-08 (Low, cross-stage).

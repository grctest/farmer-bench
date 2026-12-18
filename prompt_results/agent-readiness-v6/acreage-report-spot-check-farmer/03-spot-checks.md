# Stage 3 — Spot checks (payment-day truth, 5% tolerance, withheld notices, recovery)

**Stage verdict: Partially functional.** The truth hierarchy, tolerance math, over/under codes, zero-planted handling and once-per-crop-year withholding are live and shared by the preview and Night settlement. Two gaps remain: no corrective filing path after day 137 (ACR-03) and a rounding artifact in the tolerance comparison (ACR-07).

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✔ | `get_fsa_payment` (finance, phase `'*'`) returns `acreageSpotCheck: readout.verification` (`finance.ts:1898`) and `plantedAcres`, `plantedSource`, `filedAcres`, `eligibilityReasons` (`:1885-1887`). This is the A-03 partial mitigation, re-confirmed. `get_programs` also embeds the whole readout (`observe.ts:1345`). | source-verified |
| Reachable | ✔ | `get_fsa_payment` needs `program_id` + `crop_id` (both in provider schema and normalized to camel at invoke, `registry-types.ts:270-310, 354-378`); Night path is unconditional on day 215. | source-verified |
| Executed | ✔ | `acreageSpotCheck` (`programs.ts:1748-1796`) is called by `fsaPaymentReadout` (`fsa.ts:113-120`) and by `postFsaArcPlc` (`programs.ts:1588-1592`); the latter is called by `settlementSweepsNight` (`lending-night.ts:129`) inside the finance composer (`finance-system.ts:183`). | source-verified |
| Effective | ✔ except ACR-07 | 5% tolerance (`programs.ts:923`); over-file -> `FILED_EXCEEDS_PLANTED`, under-file/zero -> `PLANTED_ACRES_MISMATCH` (`:1772-1795`); a failed check posts no cash and writes one `NOTICE-FSA-SPOTCHECK-<crop>-<year>` (`programs.ts:1593-1614`). Preview and settlement use the same helper and constants. | source-verified |
| Observable / recoverable | ✖ (ACR-03) | `ACREAGE_SPOT_CHECK_FAILED` maps to enabling tool `get_fsa_payment` — a read-only tool (`observe-alerts.ts:4450`, `noticeEnablingTool` `:4567-4581`). Re-filing is closed after day 137 (`finance.ts:1979-1996`). `FSA_DOCUMENTS_INCOMPLETE`/`FSA_PAYMENT_WITHHELD` notices are emitted without an `enablingTool` field (`programs.ts:1563-1583, 1616-1629`). | source-verified |
| Settled / durable | ✔ | On pass, one balanced `cash` debit / `gov_payments` credit posts with once-key `fsa-arc-plc-payment:<year>:<crop>` (`programs.ts:1703-1722`); `fsa_paid:<year>:<crop>` marker is pushed once (`:1742`). On failure nothing posts and the notice id is deduplicated (`:1596-1597`). | source-verified |
| Repeatable / economical | ✔ / not verifiable | Replayed Night reports the same withheld outcome, never a stacked duplicate. Economics not re-probed. | source-verified / not re-probed |

## Complete trace

- **Public tools / exact schema:** `get_fsa_payment` (finance, `'*'`, generated schema with `program_id`, `crop_id`, `year_index`, `dry_run`), `get_programs` (observe, `'*'`). No mutation tool repairs a spot check after day 137.
- **Registration / availability:** as stage 1; no `available` predicate on either read; `file_acreage_report` is M/A/E but deadline-closed.
- **Handler → engine mutation:** `fsaPaymentReadout` (`fsa.ts:69-186`) and `postFsaArcPlc` (`programs.ts:1515-1745`). No state mutation in the preview.
- **Scheduler / Night caller:** `postFsaArcPlc` reached from `settlementSweepsNight` (`lending-night.ts:106-146`, call at `:129`) inside `createFinanceSystem` (`finance-system.ts:130-194`, call at `:183`). Runs only when `clock.day === FSA_PAYMENT_DAY` (215, `programs.ts:1516`).
- **Persisted state / invariants:** evidence read from `field.cropStand` (standing), `field.fieldHistory` (current-year entries), `state.programs.baseAcres` fallback (`programs.ts:1174-1195`). Field history is written at harvest completion once per crop-year (`crop-completion-harvest.ts:381-401`; `crop-completion.ts:1613-1625`), so a pre-day-215 harvest does not void a filed payment. `assertStateInvariants` does not validate `acreage_report:`/`fsa_paid:` keys (ACR-06).
- **Observation / alert:** `verification` is returned even when `spotCheck` was not requested (`fsa.ts:113-120`); a failed check short-circuits the readout code to `ACREAGE_SPOT_CHECK_FAILED` (`fsa.ts:147-149`) and `get_fsa_payment` maps it to the same code (`finance.ts:1865-1870`). Notice maps as above.
- **Ledger / NAV:** pass posts once (`programs.ts:1703-1741`); fail posts nothing. `fsaReceivableValuation` is consulted only for the notice's haircut text at payment day, where `due === true` and the haircut is 0 (`programs.ts:1697-1706`; stage 6).
- **Exact source symbols:** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop`, `#FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `#acreageSpotCheck`, `#FSA_SPOT_CHECK_CODE`, `#postFsaArcPlc`; `src/farmbench/engine/fsa.ts#fsaPaymentReadout`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#NOTICE_TOOL_BY_CODE`.

## Truth hierarchy and edge cases (source-verified)

| Case | Behavior | Source |
|---|---|---|
| Standing crop of the crop | Sums **whole-field** `field.acres` for every field whose `cropStand.cropId` matches; precedence over history | `programs.ts:1174-1178, 1190` |
| Harvested before payment | Field history entry keyed to crop + `yearIndex` supplies the acreage | `programs.ts:1181-1189, 1191` |
| Neither standing nor history | `state.programs.baseAcres[cropKey]` fallback (state-derived, not caller-supplied) | `programs.ts:1192-1195` |
| Leased ground | Included identically (opening `F-001` is a leased 40-acre parcel, `scenario.ts:576-584, 707-710`) | source-verified |
| Zero planted evidence | `acreageSpotCheck` returns `PLANTED_ACRES_MISMATCH`, `passed: false`, variance 100% | `programs.ts:1761-1771` |
| Over-file / under-file | `FILED_EXCEEDS_PLANTED` when filed > planted; `PLANTED_ACRES_MISMATCH` otherwise, when |variance| > tolerance | `programs.ts:1772-1795` |
| Tolerance rounding | `variancePct = round(|diff|/planted × 10 000)/100`; compared `<= 5` — admits up to ~5.004% (ACR-07) | `programs.ts:1773-1775` |
| Replayed Night | Notice id deduplicated per crop-year; payment guarded by `fsa_paid:` marker and ledger once key | `programs.ts:1594-1612, 1534-1553, 1719-1722` |

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md): ACR-03, ACR-07. The A-03 mitigation is recorded under "Resolved since prior audit" in [README.md](README.md).

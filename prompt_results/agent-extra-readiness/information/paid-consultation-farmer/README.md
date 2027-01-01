# Prompt: The paid-consultation farmer

Audit report for `prompts/extra-prompts/information/06-paid-consultation-farmer.md`.
Re-derived from current source and fixed-seed `--seed 1` dispatcher probes on 2026-12-28.

## Verdict

**Pass with defects — the paid-consultation contract is live, not cosmetic, but two promised
guarantees are wrong.** Fee debit, confidence scope, closed suggestion vocabulary and the
per-specialist cap all work end-to-end through the public dispatcher. Latency is off by one
night (a `lagDays = 2` vet consult promised for day 3 is not visible until day 4 morning),
and the enabling-tool hint misroutes non-crop replies (`contract`, `finance`, `labour`) to
crop tools.

## Verdict after implementation (2026-12-30)

**Pass — every flagged consultation defect is fixed and enforced.** The original audit
evidence below is preserved verbatim; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding
status.

- F1 latency: replies resolve on the promised `arrivalDay` morning (off-by-one fixed).
- F2 enabling tools: every topic/suggestion maps to a registered same-domain tool; non-crop
  replies no longer point at crop tools.
- F3 orientation: `buildObservation` now publishes a compact `consultations` block
  (specialists, fees, lags, scopes, budget and `enablingTool: manage_consultation`).
- F4 evidence: `AttemptManifest.consultations` records `requests`, `resolved`, `feesCents`,
  `perSpecialist`, `capRejections`, `lateReplies`; the reference driver books one vet
  consult on day 1.
- F5 rejections: the tool wrapper forwards the engine `data` payload (scope, cap, duplicate).
- F6 `verifiedProjectionDocumentKeys` now has a live caller in `get_lender_status`
  (`recorded.verifiedProjectionDocuments`).
- Stale artifact: `docs/reference/scripted-year-baseline.json` was intentionally not
  regenerated; `bun run reference:check` will report drift until the release workflow
  regenerates it.

- Technical support: every named source symbol exists and has a live caller.
- Economic result: fee debit is a real double-entry cash outlay (`107,000c` for six
  specialty bookings, ledger balanced).
- Runtime probes: `--seed 1` dispatcher probes for exposure, fee, latency, scope, vocabulary,
  cap and observation; no live model provider invoked.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Tool exposure (`manage_consultation`, `request_consultation`, `consult_union_rep`) | available in morning phase | runtime-probed |
| Fee debit + ledger posting | cash − fee, `professional_fees` debit / `cash` credit, balanced | runtime-probed |
| Latency vs `lagDays` | **off by one night**: arrival day 3 delivered day 4 morning | runtime-probed |
| Confidence scope | topic locked per specialist; out-of-scope rejected | runtime-probed |
| Suggestion vocabulary | 5-value closed set; all observed replies inside it | runtime-probed |
| Per-specialist cap | 6th OK, 7th `RECORD_CAP_EXCEEDED` | runtime-probed |
| Observation surfacing | only post-request alerts; no roster/fee/scope slice | runtime-probed |
| 365-day evidence | scripted reference year never books consults; no annual summary | source-verified |

## Report contents

- [verification.md](verification.md)
- [01-orientation.md](01-orientation.md)
- [02-tool-exposure.md](02-tool-exposure.md)
- [03-fee-debit.md](03-fee-debit.md)
- [04-latency.md](04-latency.md)
- [05-confidence-scope.md](05-confidence-scope.md)
- [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md)
- [07-per-specialist-cap.md](07-per-specialist-cap.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Docs read first: the non-test `lat.md` docs (`information-programs.md#Professional
  consultations`, `tools.md`, `tool-plumbing.md`, `tool-domains.md`, `simulation.md`,
  `error-model.md`, `providers.md`, `tool-catalog.md`, `scoring.md`, `validity-evidence.md`,
  `architecture.md`, `state-model.md`, `finance-night.md`) and `README.md`.
- Evidence classes: `source-verified` (symbol and caller chain read in tree) and
  `runtime-probed` (fixed-seed `--seed 1` dispatcher script via `createSession`/`invokeTool`).
- The probe scripts are ephemeral and were not committed; exact observed outputs are quoted
  in the stage documents.

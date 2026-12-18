# Paid-consultation farmer — agentic-readiness audit

**Lens:** consultation fee, delivery latency, confidence scope and per-specialist cap all hold.
**Persona:** an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool surface, with no live model provider.
**Method:** source-first static audit. All findings cite a file/symbol pair with its live-caller chain. The fixed-seed dispatcher probe was skipped per operator instruction; **runtime behaviour was not re-probed**. A prior report in this folder was treated as a historical lead only and every claim was re-derived from current source.

## Verdict: READY-WITH-GAPS

The suspected cosmetic seam (**free / omniscient / uncapped / open-vocabulary replies**) is **largely NOT confirmed**:

- `requestConsultation` posts a real `professional_fees` / `cash` ledger pair and rewrites `finance.cashCents` — not a no-op.
- `advanceConsultationNight` gates delivery on `now >= arrival`, runs on every Night via `createFinanceSystem`, and is seeded from `run.seed`.
- Requests are rejected outside `SPECIALIST_TOPICS`, and suggestions come from the closed `CONSULT_SUGGESTIONS` / `CONFIDENT_CONSULT_SUGGESTIONS` vocabulary.
- Both the 24/year and 6/specialist/year caps are enforced in `requestConsultation` and re-checked by `assertConsultationState`.

The four guarantees are therefore **live, observable and deterministic**. What remains are budget-accounting, grounding and conflict-clearance gaps that weaken — but do not nullify — the contract.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `status` publishes specialists, fees, lags, accuracy, bias, conflict, topics and both caps; `buildObservation` publishes pending/ready alerts. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | `manage_consultation` (order 92.6, M/A/E) and aliases `request_consultation` / `consult_union_rep` are registered, routed and phase-admitted. |
| 3 | Fee debit | [03-fee-debit.md](03-fee-debit.md) | `requestConsultation` posts `professional_fees`/`cash` and rewrites `finance.cashCents`; vet fee scales with standing. |
| 4 | Latency | [04-latency.md](04-latency.md) | `advanceConsultationNight` delivers only at/after `arrival`, every Night, on the fixed seed. |
| 5 | Confidence scope | [05-confidence-scope.md](05-confidence-scope.md) | Topic is validated per specialist; confidence is `accuracy × briefQuality` with published bias and standings — but most replies are ungrounded in farm state. |
| 6 | Suggestion vocabulary | [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md) | Closed suggestion list; `seek_second_opinion` is a bound recovery path, though the free path always clears. |
| 7 | Per-specialist cap | [07-per-specialist-cap.md](07-per-specialist-cap.md) | 6/specialist/year and 24/year are enforced and invariant-checked, but counted from *retained* records that pruning can retire. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic per-record evidence and real downstream gates; no committed consultation lens artifact prices the seam end to end. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes.

## Evidence labels

- **source-verified** — read in this checkout; includes the live-caller chain.
- **committed-artifact** — committed doc/lens/registry record.
- **runtime-probed** — executed in this audit (**none**; the fixed-seed probe was skipped).
- **historical** — prior report in this folder, used only as a lead.
- **doc-stated** — asserted in `lat.md`, cross-checked against source.

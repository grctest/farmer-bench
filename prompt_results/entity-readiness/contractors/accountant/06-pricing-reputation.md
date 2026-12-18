# Stage 6 — Pricing and reputation

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 6.1 | The accountant fee is the catalog constant 20,000¢; only the vet gets a reputation fee multiplier | source-verified | `consultation.ts#requestConsultation` (463–474); `SPECIALISTS.accountant` (61–68) |
| 6.2 | The fee is debited once per accepted request: `professional_fees` debit / `cash` credit | source-verified | `#requestConsultation` (523–547) |
| 6.3 | The fee is not caller-adjustable: the closed schema has no fee/cost property and unknown keys are rejected | source-verified | `registry/consultation.ts` inputSchema (67–163); `tool-validation.ts#validateToolArgs` (252–327) |
| 6.4 | A refusal (unknown specialist, wrong topic, short brief, duplicate, cap, insufficient cash, year horizon) returns the same state with no posting | source-verified | `#requestConsultation` (375–502) |
| 6.5 | Cancelling before arrival reverses the fee exactly; cancelling once the reply is due forfeits it (`losses` debit / `professional_fees` credit) | source-verified | `#cancelConsultation` (1529–1645), refund/forfeit branches (1546–1577) |
| 6.6 | Confidence applies accuracy and bias: `skill = accuracy × briefQuality`, `confidence = clamp(0.3, 1, (skill − bias + (draw − 0.5) × 0.2) × terms)`; accountant `terms = 1` | source-verified | `#advanceConsultationNight` (613–631) |
| 6.7 | A no-conflict specialist gets `biasShift = 0`, so the published bias lowers confidence but does not tilt the suggestion | source-verified | `#advanceConsultationNight` (632–641) |
| 6.8 | Accountant has no reputation counterparty and no `adjustReputation` call on booking, settlement or cancellation | source-verified | `reputation.ts#COUNTERPARTY` (16–40); `consultation.ts` (548–580, 764–786, 1605–1639) |
| 6.9 | With a full brief (≥ 80 chars → briefQuality 1) confidence is always in [0.76, 0.96], so the 0.5 projection gate always passes when grounding ≥ 0.66 | source-verified | formula 6.6; `briefQuality` (495–497); `MIN_PROJECTION_QUALITY` (141); grounding (647–653) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request`; `action=status` publishes `costCents`, `lagDays`, `accuracy`, `bias`, `conflict`, `topics` for the accountant.
- **Registration and availability predicate.** `observe` / `M/A/E`.
- **Handler.** `registry/consultation.ts` (174–210), `(295–315)` for cancel.
- **Engine mutation.** Fee posting + record (507–547); refund/forfeit posting on cancel.
- **Scheduler/Night caller.** Confidence and deliverables at Night (`finance-system.ts` 184).
- **Persisted state and invariants.** `costCents` must equal the catalog fee exactly for non-vet specialists (`assertConsultationState` 1587–1592).
- **Observation/alert.** Fee and cost published on the pending/ready card (`consultationAlerts` shared fields 1432–1462).
- **Ledger/NAV settlement.** Stage 10.
- **Exact source symbols.** `SPECIALISTS`, `requestConsultation`, `cancelConsultation`, `advanceConsultationNight`, `reputationServiceFeeMultiplier`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Effective: pass for the priced service.** The fee is real, fixed, state-derived and settled once; the accuracy/bias fields really enter the confidence draw.
- **Caveat:** with a normal brief the worst roll (0.76) is still far above the 0.5 gate, so the published accuracy band does not produce a meaningful failure mode (ACC-M2). The specialist's accuracy/bias formula is also separate from the shared information-source math (ACC-L6).

## Findings

- [ACC-M2](findings-and-fixes.md#acc-m2) (gate threshold below the reply's own verification threshold).
- [ACC-L4](findings-and-fixes.md#acc-l4) (standing-neutrality undocumented).
- [ACC-L6](findings-and-fixes.md#acc-l6) (specialist accuracy/bias not on the shared advice math).

# Stage 7 — Observation and alerts (forward contract)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Terms readout | `get_contract_terms` publishes contract status, delivered/shortfall quantities, settlement and receipt | Pass |
| Deadline wall | `namedDeadlines` includes next-year delivery with `get_contract_terms` (prompt FWD-03 resolved) | Pass |
| Shortfall notice | `CONTRACT_DEFAULT` with shortfall, buyback payable id, lien id and `pay_off_lien` when lots were blocked | Pass |
| Buyer default notice | Deferred-payment haircut notice names the buyer and cents | Pass |
| Appeal path | `appeal_contract_default` advertised on blacklist rejection | Pass |

Trace: `namedDeadlines`; `settleDueForwardContracts` notices. No finding.

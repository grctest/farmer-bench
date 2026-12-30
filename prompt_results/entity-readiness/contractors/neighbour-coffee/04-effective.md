# Gate — Effective

Evidence class: **source-verified**. No runtime probe.

## Result

**Partially effective.**

| Check | Result | Evidence |
|---|---|---|
| Intended variable changes | partial | read value/errorBand reflect published accuracy/bias and fidelity; owner-hours increment; price signal shifts `sell_spot` by ≤ 100 bps (`NC-01`); basis/HTA signals feed contract rails within caps |
| Dependent reads consume persisted truth | pass | `adviceSaleDecision` resolves only persisted `deliveredSignals`, never caller labels; settlement memo uses the stored signal |
| All sale outlets enforce the same gates | pass (scoped) | `sell_spot` rejects `UNKNOWN_ID`/`STALE_ADVICE` before cash; `sign_marketing_contract` uses `adviceBasisLockDecision`; `adviceHtaDecision` |
| Accuracy as advertised | **fail** | realized direction is bias-dominated (~66% above truth) and not the published 0.55 (`NC-07`) |
| Lag effect | partial | immediate read not decision-usable; but live-tick delivery is one day late (`NC-08`) and weather/equipment topics never stage (`NC-09`) |

See [04-lag-and-decision-value.md](04-lag-and-decision-value.md) and
[08-profit-invariants-and-repeatability.md](08-profit-invariants-and-repeatability.md).


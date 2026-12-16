# Stage 1: Feedstock gate

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_digester` (markets domain, `M/A/E`) | `src/farmbench/tools/registry/diversification.ts:325-345` |
| Reachable | Herd head ≥ 100 and power available; cash ≥ capital | `src/farmbench/engine/diversified-enterprises.ts:1070-1109` |
| Executed | One digester only; unique id from the collection | `diversified-enterprises.ts:1094-1097`, `:1113-1114` |
| Effective | Capital posted once with a ledger once key; decommission liability booked | `:1121-1157` |
| Observable | `SCALE_NOT_MET` names `buy_livestock`; `INSUFFICIENT_FUNDS` reports cash | `:1071-1109` |
| Settled | `equipment` debit / `cash` credit plus `losses`/`accounts_payable` | `:1130-1157` |
| Repeatable | `ALREADY_BUILT` from the collection and once keys | `:1095-1097`, `:1121-1129` |

## Trace and notes

- `DIGESTER_MIN_HEAD = 100` (`:260`).
- Capital, resale share and decommission share come from module constants; a caller cannot set them.
- The structure record carries `capacity: head` and `resaleValueCents = capital × resale share` (`:1168-1177`).

Findings: none.

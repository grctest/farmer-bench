# Gate 08 — Valued and refused correctly — soybean

Gate statement: spot, contract, food-grade, crush, donation, and feed outlets consume the same grade, moisture, dockage, and specialty truth; no caller label upgrades a lot.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Spot/contract/food-grade/crush/donation/feed outlets (`markets.ts`, `markets-specialty.ts`, `logistics.ts`, community donation) |
| Registration/availability predicate | Channel `crop_ids`; specialty programme terms `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Handler | Sale call sites into `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; IP via `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Engine mutation | None at sale; caller price/label keys ignored; premium only when `passedSpec` holds |
| Scheduler/Night caller | Night downgrade only |
| Persisted state | Single grade (`#effectiveGradeForLot`, soybean profile 11–13% safe); identity gates `#specialtyIdentityGates` + `#offTypeToleranceMet` (0.02) |
| Observation/alert | Tickets quote graded value; `IDENTITY_GATES_FAILED` on gate failure |
| Recovery action | Pre-sale drying changes persisted moisture first; labels cannot rescue grade |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; contract fallback `#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Cash/receivable once per lot; no double sale |

Verdict: Partial (gates are live and document-driven by design, but a caller-supplied fake food-grade/high-oleic label refusal is not runtime-probed — see F-SOY-01)
Evidence class: source-verified (combined behavior unverified).

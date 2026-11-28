# Stage 13 — Donation record durability across ticks

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Non-cash `DonationRecord` persisted | `src/farmbench/tools/registry/community.ts:243-253` | source-verified |
| Intake reset keeps receipts/points | `src/farmbench/engine/community.ts:279-295` | source-verified |
| Duplicate standing gain rejected | `src/farmbench/tools/registry/community.ts:198-207` | source-verified |
| `get_community` standing gain visible | `src/farmbench/engine/community.ts:382-458` | source-verified |
| 3.1 km south placement | `src/farmbench/catalog/data/community/neighbours.json:62-71` | source-verified |
| No settlement-ticket receivable | `src/farmbench/tools/registry/community.ts:1195-1369` | source-verified |

## Complete trace

- Donation receipts and donated points survive `resetFoodBankIntake`; replay of the same transfer id is rejected; standing persists in neighbour and reputation state.
- NAV neutralizes donated points but status reads do not disclose the split (NB-03); generic trade can still emit a sale (FB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Non-cash record durable — yes. Second standing gain rejected — yes. Nearby neighbour — yes. No receivable — yes.

## Findings raised here

- FB-01 (High), NB-03 (Low).

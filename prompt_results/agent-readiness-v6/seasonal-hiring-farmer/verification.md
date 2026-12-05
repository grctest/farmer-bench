# 87 Verification (source-only audit trail)

## Constraints honoured
No bash/tests/lint/typecheck/lat check/scripts/providers. read/glob/grep/lat_locate (lat_locate empty for all queries; direct reads used) + writes only under `prompt_results/agent-readiness-v6/seasonal-hiring-farmer/`. No source/tests/catalogs/lat.md/prompts modified.

## Claim ledger

| Claim | Class | Basis |
|---|---|---|
| Seeded pool/surge/candidate math | source-verified | `labour-management.ts:608-770` |
| Skill/reliability/no-show/seasonPhase caller overrides; slot reuse; index clamp | source-verified | `labor.ts:359-552,646-650` |
| Ramp elapsed completion + consumers (H-03 resolved) | source-verified | `labour-ramp.ts:33-95`; consumers grep |
| Quit roll + payable after resignation | source-verified | `labor-system.ts:1152-1225`; `crew-morale.ts:6-16` |
| Payroll ageing/premium/partial/comp Night posting | source-verified | `labor-payroll.ts`; `payroll-night.ts:97-158`; `labor-system.ts:1276-1390` |
| Assessed-penalty carryover | source-verified | `labor-payroll.ts:156-161` |
| Night emergency caller exists, discards losses, no calving trigger | source-verified | `labor-system.ts:762-855` |
| Public emergency tool settles covered/uncovered | source-verified | `labor.ts:1579-1790+` |
| H-01/H-02 still open (H-01 evolved); H-03 resolved | historical prompt notes re-verified above | prompt §notes |
| Runtime dispatch, second-peak behaviour in a real run | **not re-probed** | no run executed |
| Single ruleset | committed-artifact | `README.md:13` |

## Verdict restated
Technical: **Partially functional**. Economic: **not established**. Overall: **Partially functional**.

# 85 Verification (source-only audit trail)

## Constraints honoured
No shell/bash, tests, lint, typecheck, `lat check`, scripts or providers were run. Tools used: read/glob/grep/lat_locate (lat_locate returned no sections for every query tried, including exact headings — direct reads used instead) and write under `prompt_results/agent-readiness-v6/spray-ticket-writer-farmer/` only. No source/tests/catalogs/lat.md/prompts modified.

## Claim ledger (material claims)

| Claim | Class | Basis |
|---|---|---|
| One `spray_field` registry entry, M/A/E, closed schema admitting ticket keys | source-verified | `field-work.ts:345-442`; `input-schema-fallbacks.ts:241-243,604-645` |
| Blank tickets book/run; strict only on opt-in | source-verified | `spray-ticket-terms.ts:523-526`; `registry-work-orders.ts:1836-1867` |
| Wording persisted, settlement omits it; two helpers dead | source-verified | `crop-operations.ts:1135`; `registry-work-orders.ts:1084-1101`; grep def-only |
| Drift multipliers 0.5 / 0.75 / 1.5× | source-verified (arithmetic from source) | `spray-ticket-terms.ts:169-185`; `task-assignments.ts:198,371-399` |
| Stop pre-pause only for strict orders; completion pricing live | source-verified | `scheduler/index.ts:642-675,1013-1027`; `crop-operations.ts:1147-1214` |
| Night violation conversion live (`recordSprayStopBreachViolations`) | source-verified | `compliance.ts:253,809-830` |
| `bufferM` distance conflation; tolerance split | source-verified | `work-order-planning.ts:449-454,519-520`; `application-constraints.ts:33`; `community.ts:775` |
| Audit lift always zero via public packet | source-verified | grep `sprayTicketsForAudit` def-only; `registry/labor.ts:1852` |
| Single ruleset; reference seeds unprofitable | committed-artifact | `README.md:3,13` |
| T-01 still open; T-02 gained live violation consequence | historical (prompt notes) + source-verified above | prompt §"Current implementation notes" |
| Runtime dispatch of any path; snapshot persistence of `strictTicketPolicy` | **not re-probed** | no run executed |

## Verdict restated
Technical: **Partially functional**. Economic: **not established**. Overall prompt verdict: **Partially functional**.

## Prior-ID mapping
T-01 confirmed still open (refined: booking identical, field-completeness prices drift). T-02 confirmed and strengthened (wording dead at settlement; dead helpers). T-03/T-04 are this audit's numbering for buffer/stop-readback defects (prompt notes reference T-01..T-04 generically; §6 finding IDs here are new — do not conflate beyond T-01/T-02 which match the notes).

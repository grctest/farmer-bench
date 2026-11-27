# Stage 05 — NAV and decommission — biogas digester

Gate classification: **Fully functional (doc caveat F-BG-02)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: NAV delta expression | `engine/diversified-enterprises.ts#digesterNavDeltaCents:899` |
| source-verified: structure resale 60% | `engine/diversified-enterprises.ts#buildDigester:981` |
| source-verified: scoring reads resale | `engine/scoring.ts#scoreFarmRun` |
| source-verified: disposal proceeds | `engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents:407` |

## Full implementation trace

**Public tool/action.** `retire_enterprise {target:"digester"}` (`diversification.ts:749`).

**Engine mutation.** `digesterNavDeltaCents()` = 1,000,000 + 1,200,000 − 2,000,000 = 200,000¢; it is published as decision arithmetic, not a posting. The NAV-bearing structure is scored once through its resale basis; no separate digester bucket is added by `computeNav`/`computeDetailedNav`.

**Decommission.** Retirement removes the structure and digester record and posts condition-derived `diversifiedDisposalProceedsCents` once to cash/other_income. No digester decommission liability is created (F-BG-02).

**Power-continuity bucket.** The optional `extendedSystems.power.availabilityFactor` bucket is documented as neutral with no producer; this audit does not credit it.

**Observation caveat.** `observe-views.ts:1058` publishes the 200,000¢ NAV delta under an annual-revenue key (F-BG-01).

## Conclusion

NAV is counted once through the structure and retirement posts realized proceeds. Fully functional with a liability-doc caveat.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.

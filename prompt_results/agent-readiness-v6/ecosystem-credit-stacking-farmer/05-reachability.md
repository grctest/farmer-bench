# 05 — Reachability & second season

Stage question: does `programsToolEntries` expose enrollment and verification
with enabling tools and deadlines, and does a second season re-enroll without
carrying payment forward? **Reachable, but via two divergent enrollment tools
(F101-03); second-season re-enrollment works.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Season enroll tool | `enroll_ecosystem_market_season` (`programs.ts:988-1153`, M/A/E): short-term 1y programme, practice-eligibility via state ops-log required **before** enroll (`:1024-1036`), duplicate → `ALREADY_ENROLLED`, stacking → `PROGRAM_CONFLICT` (`:1038-1072`), registry fee posted debit professional_fees / credit cash (`:1109-1128`) | source-verified |
| Legacy enroll tool | `enroll_ecosystem_market` (`advanced-systems.ts:1560-1687`, phase `*`): catalogue term (3–5y), practice eligibility computed but only field errors block; missing practice evidence enrolls anyway with `pendingEvidence` (`:1594-1603,1682`); **no duplicate/stacking check** | source-verified |
| Verify/settle tools | `verify_ecosystem_credits` + `settle_ecosystem_credits` (`advanced-systems.ts:1689-1852`, phase `*`, hand-written schema admits recordId/fieldId/loggedActions/practice) | source-verified |
| Cancel tool | `cancel_ecosystem_enrollment` (`programs.ts:1154-1264`) — stage 04 | source-verified |
| Registration | All four spread into `TOOL_REGISTRY` (`registry.ts:173,205`); phases `*` or M/A/E both reachable in normal rounds | source-verified |
| Deadlines/observation | Contract-end deadlines pushed per record with enabling tool `settle_ecosystem_credits` (`observe-alerts.ts:898-915`); verified-credit NAV slice in observation (`observe-views.ts:1597`) | source-verified |
| Second season | Duplicate/stacking guards key on `startedYearIndex === current year` (`ecosystem-markets.ts:287-314`); last-year records (expired/settled) do not block a fresh enrollment; settled stamps prevent payment carry-over (`:359-365`) | source-verified |

## The divergence (F101-03)

The two enrollments write the same records table with different terms
(1y vs catalogue 3–5y), different ordering semantics (practice-before-enroll
vs enroll-with-pending-evidence), and different guard sets (legacy tool will
enroll a second programme on the same field-year, charge its registry fee,
and only fail later at verify — with the fee sunk and the record mutated to
`rejected`). An agent following tool descriptions cannot tell which is
canonical for a 365-day season; only the season tool's description mentions
the 365-day reachability rationale.

## Ordering friction worth naming

Season-tool enrollment requires the practice actions already filed
(`plant`/`fertilize`/`plant+terminate`) *before* enrollment, so the natural
enroll→practice→verify ordering is inverted on that surface; the legacy tool
permits enroll-first. Either order works on one of the two tools — see fix.

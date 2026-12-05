# 50.1 Orientation — functional (read layer), with farm-flag caveat

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `get_welfare_report` `*` | animal-care entries (order ~90 group) | inline | none | n/a | reads herds/care/housing | per-herd + farm report, `careDutyCoverage()` | none | `tools/registry/animal-care.ts:803-840`; engine `livestock-welfare.ts:96,243` | Exposed ✓ |
| `get_herd_status` `*` | foundation | foundation reader | none | n/a | herd rows | herd detail | none | `foundation.ts:135` | ✓ |
| `manage_livestock inspect` `M/A/E` | `livestock.ts:86-95` (`available livestock>0`, prerequisite livestock) | `manageLivestock` | none | n/a | herd | inspect incl. welfare-adjacent fields | none | `registry-livestock.ts#manageLivestock` | ✓ |

Verified sameness: `herdWelfare` (`livestock-welfare.ts:96-227`) derives score from space (density vs `HERD_HOUSING_CAPS`), housing points, health 20%, bedding (litter), SCC (dairy), care status, procedure score, facility (bunk/trough/creep, capped erosion into care `:179-196`). `welfareBand` (`:67`), `welfarePremiumMultiplier` (`:77`, <50 discount 0.9–1.0, ≥65 premium to +8% at 100), `meetsMinimumStandard = score>=50` (`:215`) — same report feeds `get_welfare_report`, observation projection (`observe-alerts.ts:3063-3089`) and settlement readers (stage 06). Buyer-standard flag is therefore state-derived, not caller-labelled ✓.

Caveat: `farmMeetsWelfareStandard` (`:283-285`, every herd ≥50) is a *different* signal from the per-herd premium. `get_welfare_report` publishes both farm and herd views (`animal-care.ts:817-840`), so an agent can read the distinction; but settlement outlets gate/report inconsistently (stage 06, Finding WP50-02).

Empty-farm edge: `farmWelfare` returns score 100/excellent with no herds (`:254-262`) — vacuous pass; harmless for a livestock persona (prerequisite domain blocks tools) but noted Low in findings.

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ (reads) Observable ✓ Settled n/a Repeatable ✓.

# Feed disaster aid (`feed_disaster`) program-entity audit

- Prompt: `prompts/plan-prompt/program-06-feed-disaster-aid.md`
- Report folder: `prompt_results/entity-readiness/programs/feed-disaster-aid/` (all deliverables here; no earlier folder was written)
- Method: **source-first static audit** of the current tree. No `bun test`, no full check chain, no live model/provider and no dispatcher probe were run. Runtime behavior was **not re-probed**.
- Evidence frame (recorded, **not executed**): seed **3**, `standard` ruleset, default opening scenario, **365-day horizon / 4 phases per day**. The seed was chosen deliberately rather than relying on seed 1 or generic reference profitability; **no profitability result is claimed**.
- Label key: **source-verified** = derived from current source; **historical** = prior-audit text kept only as a lead; **committed-artifact** and **runtime-probed** = none produced here. A prior report in this folder was treated as historical, and its reopened caveats were re-derived from source.

## Overall verdict

**Partially functional.** The `feed_disaster` entity is a real, filing-bound payment path: a state-backed `AidFiling` must exist, the loss day must fall inside a qualifying catalog event, a 30-day notice window is measured from the persisted filing day, the published per-acre rate and pool are single-sourced constants, a unique per-event dedupe key blocks a second claim, and one state-derived amount posts as a receivable that Night settles into cash on the due day. It is **not** a catalogue label that pays on request. It is not *fully* functional because filing acreage is still caller-declared (capped only by whole-farm acreage), the filing forces an irrelevant grazing document onto a feed claim, the "active crop insurance" prerequisite accepts a cancelled policy, the 45-day lag is clamped at day 365, and the dedicated status tool hides active unfiled events despite being described as pre-filing status.

## Separate results

- **Technical support:** 0 Critical, 0 High, 3 Medium and 2 Low **open** findings (**source-verified**). The two prior High defects (notice laundering via re-file; cross-field cap/dedupe bypass) are **resolved** in current source. One prior Low (status cap mismatch) and one prior Low (duplicated rate/pool) are also resolved; the hidden-active-events caveat is only partially mitigated by the observation `disaster` view.
- **Economic result:** **not established** by a run. Source arithmetic proves a feed claim is `min(acres × 12,000c, 3,000,000c pool, acres × 12,000c cap − prior recoveries)` (**source-verified**), so a single filing at ≥250 acres can exhaust the entire feed pool, and the rate/pool are marked provisional in source. No fixed-seed cash/NAV delta or profitability figure was produced, and runtime success cannot be claimed from a static audit.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Program identity | Pass | [stage-1-program-identity.md](stage-1-program-identity.md) |
| 2 | Loss authority | Partial | [stage-2-loss-authority.md](stage-2-loss-authority.md) |
| 3 | Documents and notice | Partial | [stage-3-documents-and-notice.md](stage-3-documents-and-notice.md) |
| 4 | Lag and dedupe | Partial | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) |
| 5 | Payment and cap | Pass | [stage-5-payment-and-cap.md](stage-5-payment-and-cap.md) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F-01 | Medium | Filing acreage is caller-declared, bounded only by whole-farm acreage; claim trusts `filing.acres` |
| F-02 | Medium | Filing requires all three documents for either kind; claim/status use the kind-specific pair |
| F-03 | Medium | `DISASTER_PREREQUISITE_MISSING` insurance gate counts cancelled policies as "active crop insurance" |
| F-04 | Low | 45-day lag clamped at day 365; `lagDays: 45` published even when actual lag is shorter |
| F-05 | Low | `get_disaster_aid_status` lists only already-filed events despite its "pre-filing" description (mitigated by observation) |

Details, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md), including the **Resolved since prior audit** subsection.
Verification record: [verification.md](verification.md).

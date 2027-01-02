# The ecosystem program `eco-carbon-cover` — single-program entity audit

## Post-implementation verdict (2027-01-01)

**Functional.** Every finding below (EC-01–EC-13) is implemented and verified
against the current source tree; the `eco-carbon-cover` loop now closes:
a completed `plant` work order on the enrolled field plus a passed third-party
field inspection verifies the claim, the verification quote is settled once per
field-year (explicitly or by the Night sweep), the credit lands in NAV and a
permanence breach claws back the settled payment. See the "Implementation
status" section of [findings-and-fixes.md](findings-and-fixes.md) for the exact
files, symbols and regression tests, and [verification.md](verification.md) for
the commands run.

No finding remains Blocked. No item is left partially implemented. The original
source-only audit below is preserved as the pre-fix baseline.

| ID | Severity | Status |
|---|---|---|
| EC-01 | Critical | Implemented and verified |
| EC-02 | High | Implemented and verified |
| EC-03 | High | Implemented and verified |
| EC-04 | High | Implemented and verified |
| EC-05 | Medium | Implemented and verified |
| EC-06 | Medium | Implemented and verified |
| EC-07 | Medium | Implemented and verified |
| EC-08 | Medium | Implemented and verified |
| EC-09 | Medium | Implemented and verified |
| EC-10 | Low | Implemented and verified |
| EC-11 | Low | Implemented and verified |
| EC-12 | Low | Implemented and verified |
| EC-13 | Low | Implemented and verified |

Audit of `prompts/plan-prompt/program-03-eco-carbon-cover.md`, re-derived from
the current source tree on 2026-12-29. No source, test, catalog, config or
`lat.md/` file was modified. No runtime dispatcher probe and no live model
provider was run in this pass (no operator authorization to probe).

## Original audit verdict (2026-12-29, pre-fix baseline — superseded above)

**Not functional** — the `eco-carbon-cover` loop cannot be completed by an
agent through the public tool surface. Catalog identity, enrollment and the
settlement/NAV plumbing exist, but the practice-evidence gate is
self-contradictory (EC-01), so no real completed cover-crop planting can ever
be verified, and therefore no credit can be settled or booked to NAV.

- **Technical support: partially functional.** Exposed tools, catalog terms,
  enrollment guards, state-derived payment pricing, ledger postings, NAV fold
  and the permanence-clawback posting all exist with live callers. The
  verification stage (the core gate) is blocked by EC-01.
- **Economic result: not reachable (source-derived; not runtime-probed).**
  With zero measurement uncertainty the program nets `+630 c/ac` credits
  against a `350 c/ac` registry fee (`+280 c/ac`); for a 40-acre field that is
  `+25,200 c` credit against `-14,000 c` fee (`+11,200 c`). Those numbers
  cannot be realised because no record reaches `verified` (EC-01).

### Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `1` (fixed, as used by the prior committed probe) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` always returns it) |
| Opening scenario | `standard` (canonical opening; `CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1460 ticks (`DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`) |
| Target program | `eco-carbon-cover`: practice `cover_crop`, measurement `model`, 5-year catalog term, 1-year season option, fee 350 c/ac, price 1,800 c/credit, rate 0.35 credit/ac-yr |
| Reference field | `F-001`, 40 acres (committed seed-1 scene in `probes/probe-ecosystem-loop.seed1.out`) |

### Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Symbol, registration, gate and branch read in current `src/` and checked against the `lat.md` map |
| `committed-artifact` | Dated artifact under `prompt_results/` (prior probe output); used only for context, never for current status |
| `runtime-probed` | Not used — no fixed-seed dispatcher probe was executed this pass |
| `historical` | Prior finding lineage (F1–F10) carried forward for continuity only |

## Section-3 stage verdicts

| # | Stage | Verdict | Anchor |
|---|---|---|---|
| 1 | Catalog identity | Partially functional (`ecosystemPracticeEligible` gates practice/crop correctly; `cropId` is not bound to field state) | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Enrollment | Partially functional (annual enrollment succeeds and charges the published fee; season path is hard-blocked by EC-01, and the annual path charges for claims it cannot verify) | [stage-2-enrollment.md](stage-2-enrollment.md) |
| 3 | Evidence authority | Not functional (state-bound corroboration exists, but the agent-filed requirement is unsatisfiable — EC-01) | [stage-3-evidence-authority.md](stage-3-evidence-authority.md) |
| 4 | Payment | Not reachable; payment mechanics themselves are correct (no caller price, once-guarded ledger posting) | [stage-4-payment.md](stage-4-payment.md) |
| 5 | Clawback and NAV | Partially functional (NAV fold is a live bucket; clawback posts, but over-charges an unsettled record and the settlement once key is record-scoped) | [stage-5-clawback-and-nav.md](stage-5-clawback-and-nav.md) |

## Headline findings

| ID | Severity | Summary |
|---|---|---|
| EC-01 | Critical | Practice evidence is unsatisfiable: auto-filed work orders are `filedByAgent:false`, `file_log_entry` refuses `ALREADY_FILED`, and eligibility requires `filedByAgent:true` |
| EC-02 | High | `ecosystemSettlementOnceKey` is per record, so two records can settle the same field-year |
| EC-03 | High | Permanence clawback is charged at 2× the quote even when the credits were never settled |
| EC-04 | High | Enrollment accepts a caller-declared `cropId` and a caller-declared measurement uncertainty (defaults to 0%) |
| EC-05 | Medium | One-season contract ends at year 1 day D — beyond the 365-day horizon, so the Night expiry/auto-settle path is unreachable in-season |
| EC-06 | Medium | A settled multi-year record can never settle a later contract year (`ecosystemCreditsSettled` is permanent) |
| EC-07 | Medium | The observation `ecosystem` slice is always pruned by the 900-char sales budget |
| EC-08 | Medium | The observation catalogue advertises only the 5-year enrollment tool, and the ecosystem slice's `enablingTool` is always `settle_ecosystem_credits` |
| EC-09 | Medium | `enroll_ecosystem_market` charges the registry fee on claims it defers to verification (`acres_exceed_field`, `no_filed_practice`) |
| EC-10 | Low | `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen` has no catalog program |
| EC-11 | Low | Practice/verification refusals carry no enabling-tool hint |
| EC-12 | Low | `verify_ecosystem_credits` schema advertises `field_id`/`logged_actions` that the handler ignores |
| EC-13 | Low | Explicit settlement reprices at the current catalog price while the Night path uses the verification quote; the NAV fallback ignores the ledger once key |

Full file/symbol fixes and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-enrollment.md](stage-2-enrollment.md)
- [stage-3-evidence-authority.md](stage-3-evidence-authority.md)
- [stage-4-payment.md](stage-4-payment.md)
- [stage-5-clawback-and-nav.md](stage-5-clawback-and-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method notes

- Source-first: every claim below is `source-verified` against current `src/` and
  `lat.md/`; the only `committed-artifact` used is the dated seed-1 probe output
  already on disk for scenario context.
- Prior-report IDs are preserved only for lineage: the earlier
  `agent-environmental-readiness-v2` report labelled the same defects `F1`–`F10`;
  this audit re-verified each against today's source and re-ranked them as
  `EC-01`–`EC-13`.
- No `bun test`, full check chain or live model provider was run.

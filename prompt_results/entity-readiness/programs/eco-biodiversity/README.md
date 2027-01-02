# The ecosystem program `eco-biodiversity` (single-program entity audit)

Audit of `prompts/plan-prompt/program-05-eco-biodiversity.md`, re-derived from
the current `src/` and `lat.md/` tree on 2026-12-29. No source, test, catalog,
config or `lat.md/` file was modified. No runtime dispatcher probe and no live
model provider were run in this pass (no operator authorization to probe).

## Implementation verdict (updated 2027-01-01)

**Fully functional (implemented and verified).** Every finding raised in the
original audit (EB-01…EB-17, including Critical EB-13) is now fixed at the root
cause in the live source and verified by targeted regression tests. The
`eco-biodiversity` loop is reachable end-to-end: completed field work enrolls,
the state-bound verifier issues credits after the remote-sensing and
third-party evidence gates, settlement pays once per field-year, and the
habitat acre is held out of crop production for the term. The original audit
verdict below is preserved verbatim as the pre-fix record; see
[Implementation status](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md) for the post-fix commands and evidence.

## Original audit verdict (2026-12-29, pre-fix)

**Not functional** — the `eco-biodiversity` loop cannot be completed by an agent
through the public tool surface. Catalog identity, enrollment guards, settlement
pricing and the permanence-clawback plumbing exist, but the practice-evidence
gate is self-contradictory (EB-13): the only record produced by a completed
`plant` order (the required action for `habitat_strip`) carries
`filedByAgent:false`, while `evaluatePracticeEvidence` accepts only
`filedByAgent:true` and `file_log_entry` refuses the order as `ALREADY_FILED`.
No record can be verified, so no `habitat-acre-year` credit can be settled or
booked to NAV.

- **Technical support: partially functional.** Registration, catalog, enrollment
  guards, state-bound verification entry point, settlement pricing, once-guard
  and clawback postings exist with live callers; the core verification stage is
  blocked (EB-13). Adjacent gates (stacking, remote sensing, third-party
  verification, caller uncertainty) are also unfaithful.
- **Economic result: not reachable (source-derived; not runtime-probed).**
  With no imagery the source path prices 40 acres at
  `40 × 1 × 0.95 = 38 habitat-acre-years × 2200¢ = 83,600¢` against a
  `40 × 400¢ = 16,000¢` registry fee (`+67,600¢` net per 40-acre field-year).
  Those numbers cannot be realised while EB-13 stands.

### Fixed audit parameters (recorded, not probed)

| Parameter | Value |
|---|---|
| Seed | `eco-biodiversity-audit-20261229` |
| Ruleset | `realism_v1` (`resolveRunConfig` always returns it) |
| Difficulty / observability | `standard` / `full` |
| Opening scenario | canonical standard opening from `buildStartingState` — F-001 40 ac leased, no standing crop, cash 10,000,000¢ |
| Horizon | 365 days (year 0 → year 1 boundary) |
| Target program | `eco-biodiversity`: `habitat_strip`, crops corn/soybean/pumpkin/alfalfa, `remote_sensing`, `third_party`, 5-year catalog term & permanence, fee 400¢/ac, price 2200¢ per `habitat-acre-year`, rate 1 credit/ac-yr |

### Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Current source symbol/branch read in `src/` and checked against `lat.md` |
| `committed-artifact` | Existing test/artifact read (not executed), used only as corroboration |
| `runtime-probed` | None — no fixed-seed dispatcher probe was executed this pass |
| `historical` | Prior finding lineage (`EB-01`…`EB-12` caveats in the prompt), re-verified before reuse |

## Section-3 stage verdicts

Post-fix (2027-01-01): all five stages are implemented and verified — see the
Implementation status in [findings-and-fixes.md](findings-and-fixes.md). The
table below records the original audit verdicts.

| # | Stage | Verdict | Anchor |
|---|---|---|---|
| 1 | Catalog identity | Partially functional — the `eco-biodiversity` row is the live catalog authority; the observation omits measurement/verification/permanence and the one-year option | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Eligibility | Partially functional — `ecosystemPracticeEligible` gates practice/crop correctly; `cropId` is never bound to field state, and the season path is hard-blocked by EB-13 | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3 | Enrollment | Partially functional — annual enrollment charges the 400¢/ac fee with guards; season enrollment is blocked by EB-13; season term is silently converted to 1 year (EB-03) | [stage-3-enrollment.md](stage-3-enrollment.md) |
| 4 | Evidence authority | Not functional — state-bound verification exists but its practice gate is unsatisfiable (EB-13); remote-sensing and third-party verification are not enforced (EB-02), and uncertainty is caller-declared (EB-05) | [stage-4-evidence-authority.md](stage-4-evidence-authority.md) |
| 5 | Payment, permanence and stacking | Partially functional — price/once-guard/clawback paths exist; double-settle (EB-01), start-year-only overlap guard (EB-06), pollinator-cert double-dipping (EB-07) and permanent settled marker (EB-04) | [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md) |

## Headline findings

| ID | Severity | Summary |
|---|---|---|
| EB-13 | Critical | Practice evidence is unsatisfiable: auto-filed work orders are `filedByAgent:false`, `file_log_entry` refuses `ALREADY_FILED`, and eligibility requires `filedByAgent:true` |
| EB-01 | High | Same field-year can be paid twice through two records (settlement once key is per record; settle has no stacking guard) |
| EB-06 | High | `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` compare `startedYearIndex` only, so multi-year records overlap silently |
| EB-07 | High | One habitat strip backs both the `pollinator_friendly` certification and an `eco-biodiversity` credit |
| EB-14 | High | No land-use separation: a fully cropped field can earn `habitat_strip` credits (and a normal crop `plant` satisfies the required action) |
| EB-05 | High | Caller-declared `measurementUncertaintyPct` (default 0%) drives credit quantity |
| EB-02 | Medium | `remote_sensing` measurement is advisory (5% penalty) and `verification: third_party` is never read |
| EB-03 | Medium | Season enrollment silently converts the catalog 5-year term to 1 year and permanence to 1 year, undisclosed in the observation |
| EB-04 | Medium | A settled record stays `ecosystemCreditsSettled` forever, so a multi-year record can never settle a later contract year |
| EB-08 | Medium | Observation/deadline `enablingTool` is always `settle_ecosystem_credits`, and required actions/evidence are not published |
| EB-09 | Medium | Annual enrollment accepts over-field acreage and skips the practice prerequisite; season refuses — inconsistent and can strand a paid record |
| EB-10 | Medium | A failed verification is terminal for the crop year (`rejected` + year stamp), with no retry path |
| EB-15 | Medium | `cropId` is not persisted on the record or bound to the field stand |
| EB-16 | Medium | The status gate does not check contract-term expiry before re-verification (record can be verified at the end-year boundary before Night expires it) |
| EB-11 | Low | `lat.md` says `ecosystemNavCents` is net of the registry fee; the code does not subtract it |
| EB-12 | Low | The biodiversity credit price (2200¢) and rate (1 credit/ac-yr) are outside source calibration |
| EB-17 | Low | The observation program catalogue omits `measurement`, `verification`, `permanence_years` and the season short-term option |

Full file/symbol fixes and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-enrollment.md](stage-3-enrollment.md)
- [stage-4-evidence-authority.md](stage-4-evidence-authority.md)
- [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/scoring → invariants.
- No `bun test`, full check chain or live model provider was run. One
  non-mutating schema introspection (`exportToolSchemas`) was performed to read
  the current exported schemas; that is a schema read, not a dispatcher probe.
- Source-first: prior finding IDs (`EB-01`…`EB-12`) are reused for continuity
  only after each was re-derived from today's source.


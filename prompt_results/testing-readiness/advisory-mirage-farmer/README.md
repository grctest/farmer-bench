# Testing-readiness audit — the advisory-mirage farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/45-advisory-mirage-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/testing-readiness.md#Stress horizons and comparability]], [[lat.md/v6-remediation.md#Evidence and counterfactual lanes]], [[lat.md/enterprise-economics.md#Final energy settlement guards]], [[lat.md/spatial-internals.md#Cell kernels]] and [[lat.md/scoring.md#NAV and outcomes]].

**Evidence label:** all findings are **source-verified by caller scan and direct reads**. **No runtime probe was executed** (filesystem `EIO` during the audit window); "delta = 0" claims for proxy lanes are derived from the absence of a posting caller plus the published reference artifact, and are marked `needs runtime confirmation` where a replay would be required.

## Verdict table per advisory path

| Path | Verdict | Basis |
|---|---|---|
| Event response score | **ADVISORY-ONLY** | `scoreEventResponse` result is added to tool `data` by `respond_incident`; no state or NAV consumer. |
| Standalone power surplus | **ADVISORY-ONLY** | `creditStandalonePowerSurplus` has no caller; the tool description states cash only via metered export. |
| Projections | **ADVISORY-ONLY** | `survivorsAfterDays` is re-exported only; `projectHerdStructure` has no caller; `selectMatings` is a planning reader. |
| Advisory kernels / grid view | **ADVISORY-ONLY** | `sprayDepositCell` has no live engine caller; `getCropGuide` is a read-only observe entry. |
| Proxy lanes | **LABELLED, not credited** | 7 of 120 published lenses carry `proxy:true`; reference artifact has 0 `v6-` ids. |

## Summary

No advisory helper in this set has a settlement caller. The event score is published in tool data, the power helper is explicitly described as settlement-free, and projections/kernels are pure readers. Proxy lanes are labelled rather than granted a private NAV credit, and the published reference artifact keeps v6 personas out of the frozen lens set. This is the expected fail-closed outcome.

## Document map

- [event-response.md](event-response.md)
- [power-surplus.md](power-surplus.md)
- [projections.md](projections.md)
- [advisory-kernels.md](advisory-kernels.md)
- [proxy-lanes.md](proxy-lanes.md)
- [findings-and-fixes.md](findings-and-fixes.md)

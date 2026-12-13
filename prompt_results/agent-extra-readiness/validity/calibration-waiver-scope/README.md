# Calibration waiver scope - fresh audit

- Prompt: `prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/calibration-waiver-scope/`
- Evidence mode: **source-verified only**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

The scoped-review machinery inside `calibration.ts` is real: a review is matched by band id and source id, its signed-off observation range is enforced, and an `expiresOn` before the comparison date stops the waiver. But the scope is weaker than the docs claim. The comparison date is a hardcoded constant (`2026-11-14`) that no production caller overrides, so expiry is frozen in time; `sourceVersion` is checked against one global constant rather than the band's source edition; and every scope field is optional, so a review with no range or expiry waives the band forever. Most importantly, the V8 publication gate consumes caller-supplied `waived: true` booleans and never consults the review registry, so the whole scope check can be bypassed from the public `farmbench validity` path.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 2 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Bands, ranges and review rules an agent can discover |
| [02-band-evaluation.md](02-band-evaluation.md) | 2 | All 68 bands evaluated against observations |
| [03-deviation-lookup.md](03-deviation-lookup.md) | 3 | How a review is found for a deviating band |
| [04-scope-validation.md](04-scope-validation.md) | 4 | Range and sourceVersion checks |
| [05-expiry-check.md](05-expiry-check.md) | 5 | Expired review behaviour |
| [06-waiver-probe.md](06-waiver-probe.md) | 6 | Out-of-range, wrong-version, expired and unbounded reviews |
| [07-acceptance-gate.md](07-acceptance-gate.md) | 7 | Aggregate acceptance decision and V8 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: live or advisory |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: scope checks exist but are time-frozen, globally versioned, optionally unbounded, and bypassable at V8.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day gameplay claim is made because runtime was not re-probed.

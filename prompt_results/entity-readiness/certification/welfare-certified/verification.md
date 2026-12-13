# Verification - welfare certified

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- All claims source-verified; none runtime-probed.

## Independent re-derivation of prior claims

| Prior item | Re-derived | Current status |
|---|---|---|
| Livestock outlets cannot earn the crop-keyed premium; herd-only farm cannot enrol | Yes: `certifications.ts:195-202`, `registry-livestock-sales.ts:925-933`, `certifications.ts:383-403`/`:446-451` | Open (WF-F01, High) |
| Premium proration mismatch | Yes: `certifications.ts:269-274` | Open (WF-P1, High) |

## Prompt premises re-checked

- `transition_years: 1` (CER-09 "premium unreachable"): current catalog has `transition_years: 0`, so the certification is in-year reachable; CER-09 does not reproduce in current source and is not re-reported.
- "`get_programs` exposes it": the certification surface is `get_certifications`.
- "welfare records survive audit and `recordWelfareReputation` moves processor standing": both true, but the two systems are not linked (WF-L3).

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run; no runtime evidence that the premium pays or that the audit suspends.

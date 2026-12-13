# Verification - transitional organic

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- All claims source-verified; none runtime-probed.

## Independent re-derivation of prior claims

| Prior item | Re-derived | Current status |
|---|---|---|
| CF-01 duplicate profile authority | Yes: `certifications.ts:29-41`, `:175-184` | Open (Low) |
| Premium proration by acres/sale units | Yes: `certifications.ts:269-274` and six sale call sites | Open (OT-1, High) |
| Audit-schedule phase divergence | **No.** The phase coordinate is a constant `'night'` (`certifications.ts:566`, used at `:579-584`), so the published schedule, the Night audit and the sale audit share one draw. | Invalidated; not re-reported |

## New in this pass

- OT-2 (outlet gating only for `local_csa`), OT-3 (premium not tied to lot provenance), OT-4 (no expiry/renewal), OT-5 (record-count readouts diverge after year 0).

## Prompt premises re-checked

- "engine-only reachable organic entry point": stale - the catalog row exists and shadows `ORGANIC_TRANSITIONAL_DEFINITION`.
- "`get_programs` exposes it": the certification surface is `get_certifications`.
- "records must be satisfied before a sale": the sale proceeds; the premium is withheld and the audit can suspend, matching the engine header.

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run: no runtime evidence that the premium is paid or that the audit suspends.

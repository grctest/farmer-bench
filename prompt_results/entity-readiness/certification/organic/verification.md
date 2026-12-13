# Verification - organic certification

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- All claims source-verified; none runtime-probed.

## Independent re-derivation of prior claims

| Prior item | Re-derived | Current status |
|---|---|---|
| CF-01 duplicate transitional authority | Yes: `certifications.ts:29-41`, `:175-184`; catalog provides the row | Open (Low) |
| Expected records vs gate | Yes: `certifications.ts:280-295` vs `:533-564` | Open (ORG-1, Medium) |
| Premium proration acres vs sale units | Yes: `certifications.ts:269-274` and the six call sites | Open (ORG-2, Medium) |
| Day-ordinal inverse off by one | **No.** `clockFromCertificationOrdinal` (`certifications.ts:67-76`) already uses `(ordinal - 1)`, the correct inverse of `yearIndex*365 + day`. Example: ordinal 1096 -> year 3, day 1 -> 1096. | Invalidated; not re-reported |

## New in this pass

- ORG-3 (outlet gating only for `local_csa`), ORG-4 (year-blind unreachability), ORG-5 (no expiry/renewal), ORG-6 (header drift).

## Prompt premises re-checked

- "`get_programs` exposes it": `get_certifications` is the certification surface; `get_programs` is the FSA/CRP program surface (`tools/registry/programs.ts`).
- "records must be satisfied before a sale": the implementation allows the sale and withholds the premium plus runs the audit, as its header states.
- "unreachable in 365 days": correct and honestly disclosed in the catalog description and `get_certifications`.

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run; no runtime evidence that the sale premium path pays or that the Night audit suspends.

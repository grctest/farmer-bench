# Lacewing release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-02-lacewing.md` against the current FarmBench dashboard.

## Verdict

Partially supported: a player can release lacewings through the specialist tool form and read releases back from field status, but the two-target value, coverage matrix, countdown and spray comparison that define this prompt have no UI at all.

## What the prompt asks for

- Present lacewing as a two-target beneficial: soybean aphid and corn rootworm, 2,200¢/acre, 35 days, provisional 0.3 efficacy.
- Make multi-target value legible: both target chips, which are present in the field, and that one release covers both.
- Keep the lifecycle visible: active badge, days remaining, suppression band, expiry and the six-release cap.
- Preview per-acre × acres and compare with the cheapest spray covering the same targets.
- Link the release to later scouting and harvest quality.
- Prevent silent mistakes: wrong field, no matching pest, duplicate same-day release, no cash, cap reached.
- Support batching several fields through the plan queue.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout and see both pests | partial | partial | partial | `scout` action exists; pest detail is only free text in the journal/inbox, not per-target rows |
| Two-target coverage matrix | no | no | no | No comparison component; `action-dialog.tsx` renders only the release tool's own schema fields |
| Release with per-acre total | partial | partial | no | `release_beneficials` via `tool-index-dialog.tsx`; total not computed in the form |
| Target filter in picker | no | no | no | No beneficial picker exists |
| Active release card with both targets | partial | partial | no | `get_field_status` output in `InboxCard` only; `SelectedEntity` has no Pests tab |
| Batch release through plan queue | yes | partial | no | `PlanTray` batches up to 12 calls and previews them; no per-field totals in the preview |
| Expiry reminder / history | no | no | no | No reminder or release-history component |

## Gaps

- No beneficial catalog or per-field target set is projected into `TurnContext`, so a coverage matrix cannot be built.
- `ActionDialog` does not show target chips or which targets a species covers; it shows raw schema fields such as `beneficialId` and `fieldId`.
- The plan tray preview (`PreviewResults`) returns tool codes and changed sections, not per-field costs or caps.
- No field-level release badge or expiry chip exists on `FarmBoard` or `SelectedEntity`.
- AI mode shows the release call only in the job log; there is no link from the call to the later scouting result.

## Proposed UX

In the **Treatment planner**, render a **Coverage matrix**: rows are beneficials and sprays, columns are the pests found in the field, and cells are text check marks ("covers" / "—"). Lacewing's row shows two checks when both are present, plus price, duration and "best when" hints. The release dialog restates "Covers 2 of 2 pests found here", shows acres × 2,200¢, the cap meter, the 35-day window with an exact expiry date, and a note that suppression applies only while the targets remain. After release, an **Active release card** lists species, both target chips, released/expires dates, days remaining, provisional suppression and a "Scout to check" button. A **Release history** table keeps expired rows with cost and any post-expiry scouting outcome. When only one target is present, show the lacewing card with a note: "Covers both, but only soybean aphid is present; a single-target option may be cheaper."

## Data and server needs

- `TurnContext` needs `beneficials[]` with `targetPests[]`, `centsPerAcre`, `activeDays`, `efficacyBand` and `provisional`, plus `fields[].pests[]` and `fields[].beneficialReleases[]` (targets array, dates, band, status).
- A coverage helper could live in the frontend over those projections; no new tool is required.
- If batching should show per-field totals, extend the preview payload (`PreviewResult.details`) in `manager.ts#preview` to include `totalCents` and `capUsed`, or add a `GET /api/sessions/:id/plan/preview` route.
- No redaction change needed beyond existing seed stripping.

## Accessibility

- The matrix is a real table with text headers and text check marks, keyboard navigable, not colour-coded.
- Prices always carry units and show per-acre and total together.
- Target chips use full pest names at AA contrast.
- The countdown is expressed as an expiry date plus days remaining, not only a ring.
- Reduced motion disables the badge pulse and pressure-bar tween.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can identify which two pests lacewing covers and whether both are present.
- [ ] Total cost is shown before confirmation with the per-acre basis.
- [ ] Active releases list both targets, days remaining and suppression.
- [ ] The cap and duplicate rules are explained and non-destructive.
- [ ] The spray comparison covers cost, duration and target breadth.
- [ ] The post-release scouting result is linked to the release in the journal.

## Core dependencies (out of scope)

- Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing is cash-only; a lot picker should appear only if real lots exist.

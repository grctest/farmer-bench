# Lady beetle release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-01-lady-beetle.md` against the current FarmBench dashboard.

## Verdict

Partially supported: `release_beneficials` is reachable as a specialist tool and `get_field_status` reports active releases, but there is no scouting-to-release planner, release lifecycle view, cap meter or spray comparison.

## What the prompt asks for

- Discover lady beetles as a field-care option: soybean aphid target, 1,800¢/acre, 30-day window, provisional 0.35 efficacy.
- Go from a scouting report to a confirmed release in a few guided steps, showing per-acre price × acres before commitment.
- Keep the release visible as an ongoing state: active releases per field, target, days remaining, suppression band and floor.
- Enforce and explain the six-release-per-field cap and same-day duplicate rule without silent failure.
- Compare the release with spraying on cost, duration, target breadth, residue and pollinator trade-offs.
- Trace the result back: later scouting pressure change and harvest quality attributable to the release.
- Keep expired releases in history and never promise elimination.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout a field | yes | yes | partial | `scout` is a crops action in `action-catalog.ts`; results appear in the journal/inbox; AI sees only the raw log |
| Find lady beetles | no | partial | no | No beneficials category in `shop-dialog.tsx`; `release_beneficials` appears only in `tool-index-dialog.tsx` via a specialist action |
| Release with cost preview | partial | partial | no | `ActionDialog` renders the schema fields but shows no `per-acre × acres` total unless the tool dry-runs; `release_beneficials` is invoked through the generic form |
| Active releases panel | partial | partial | no | `get_field_status` returns `beneficialReleases`, but it lands as text in `InboxCard`; `SelectedEntity` shows only crop/stage/acres |
| Cap and duplicate explanation | partial | partial | no | Engine reasons come back as result codes explained by `language.ts`; no cap meter or "2 of 6" count |
| Compare with a spray | no | no | no | No treatment planner or comparison component exists |
| Expiry reminder and history | no | no | no | No expiry chip or release-history table |
| Harvest attribution | no | no | no | Journal records the turn, not a crop outcome link |

## Gaps

- The field surface (`SelectedEntity`, `farm-board.tsx`) has no Pests tab or release badge, so a living release is invisible on the farm.
- `action-catalog.ts` has no beneficial action, so the Guided Farm never suggests one; `buildSuggestions` only knows mature/empty fields, herds, alerts and deadlines (`suggestions.ts`).
- There is no beneficial catalog projection in `TurnContext`; species metadata (targets, price, duration, efficacy, provenance) cannot be listed.
- `ActionDialog` has no per-acre calculator or cap meter, and no comparison view.
- The journal keeps local turn entries only; release history and observed outcomes are not persisted as a story.

## Proposed UX

Add a **Field → Pests** tab in the selected-entity panel. It lists pest rows with a bar, a plain severity label, a trend arrow versus the last scouting and a "What can I do?" button. That opens a **Treatment planner** dialog: a beneficial picker of cards (target chips, ¢/acre, 30 days, "provisional 0.35 · source: provisional catalog") beside a spray column, with a toggle between Living and Chemical. Choosing lady beetles opens a **Release** dialog with the field summary, read-only acres, 1,800¢/acre, a computed total, a cap meter ("2 of 6 releases used"), the expected window and a "Release" confirmation. The active-release card then shows "Lady beetle · soybean aphid · 24 of 30 days left · suppression band 0.35 (provisional)" with a "Scout to check" action. Expiring rows get an "expires in 3 days" chip; expired rows stay in a history table with the cost and any observed outcome. Empty state: "No beneficials active on this field. Scout to see whether a release is worth it."

## Data and server needs

- `TurnContext` projections: `beneficials[]` catalog rows (`beneficialId`, `name`, `targetPests[]`, `centsPerAcre`, `activeDays`, `efficacyBand`, `provisional`, `provenance`), and per-field `pests[]` plus `beneficialReleases[]` (`releaseId`, `beneficialId`, `target`, `releasedDay`, `expiresDay`, `suppressionBand`, `status`) from `get_field_status`-equivalent state in `observation.ts`.
- `release_beneficials` already validates the cap, duplicate and target rules; surface its reason strings as structured fields rather than relying on code text.
- No new route is required if the context carries the projections; otherwise a `GET /api/sessions/:id/beneficials` read in `manager.ts`.
- No new redaction concerns: species/prices are public; seed-bearing keys remain redacted.

## Accessibility

- The picker is a list of cards with text labels, not colour tiles; the chosen card is marked with text and `aria-pressed`.
- Tables use real headers and right-aligned tabular numbers with units (¢/acre, ¢ total, days).
- Efficacy always carries the word "provisional" and a source line.
- A pressure-over-time chart has a data-table alternative.
- Reduced motion removes badge pulses and bar tweens.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The release preview states per-acre price, acres and total before confirmation.
- [ ] Active releases show target pest, days remaining and suppression band.
- [ ] The six-release cap and same-day duplicate are explained, non-destructive and recoverable.
- [ ] Expired releases remain inspectable in history.
- [ ] The harvest result can be traced back to the release in the journal.

## Core dependencies (out of scope)

- Pest-pressure modelling, suppression arithmetic and the harvest-quality link are core-owned; the UI can present only the provisional band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing is cash-only; a lot picker should appear only when real beneficial lots exist.

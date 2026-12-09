# Nutritionist - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-12-nutritionist.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The engine supports a nutrition consult and can turn a resolved reply into a bounded ration change (`apply_advice`), but the dashboard shows no ration, FCR trend, mineral rows or copper gauge, so the copper-safety lesson cannot be seen before the player commits.

## What the prompt asks for

- Consult a nutritionist (fee, two-day reply, nutrition topic) for ration, FCR, phase-feed and mineral advice.
- Make copper safety a hard, visible check: no advice can create a toxic ration.
- Show the conflict of interest before a ration change and make a second opinion easy.
- Keep advice and ration changes separate, with feed inventory and cost impact visible.
- Preserve the specialist's standing and the pending-consult record.
- Provide a herd nutrition card, consult composer, conflict ribbon, ration preview and feed link.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See ration, FCR, phase, minerals, copper | no | no | no | Herd tiles show species/head only; no nutrition projection in `TurnContext` |
| Ask a nutritionist | partial | partial | partial | Specialist `manage_consultation` action via "More tools" -> `ActionDialog`; `schema-form.tsx` in Manual |
| Apply advice as a real ration change | no | partial | no | `apply_advice` is an action on the same generic tool; needs a consultation id typed by hand |
| Copper gate | no | no | no | Enforced in `applyNutritionistAdvice`; no gauge or block message in the UI |
| Conflict disclosure | no | no | no | `conflictOfInterest` is in status data but never rendered |
| Before/after feed cost preview | partial | partial | no | `preview-results.tsx` shows changed sections and primitive details |
| Feed inventory link | no | partial | no | `HoldingsCard` in Manual lists inventory; Guided has no feed card |
| Pending consult / due day | no | no | no | No consult tracker; inbox only shows the reply when it lands |

## Gaps

- `Guided Farm`: no herd nutrition card, no "Ask a nutritionist" verb, no ration preview and no feed link. The consult is buried in "More tools".
- `ActionDialog`: no copper gauge, no mineral rows, no conflict badge and no budget chips.
- `apply_advice` form: `consultationId` is a free-text id because consultations are not in `entity-options.ts`; a student must hunt the id in the inbox.
- No hard block card when copper is unsafe: the tool returns an error code that `language.ts` does not explain.
- `InboxCard`: reply is plain text with no conflict ribbon or next-step buttons.
- `AIScreen`: no "copper gate passed/blocked" decision line; transcript lists tool names.

## Proposed UX

Add a **Herd nutrition** panel and a nutritionist consult flow.

- **Nutrition card:** current ration, FCR sparkline, growth phase, mineral rows and a copper gauge with Safe / Caution / Toxic bands and numbers.
- **Nutritionist panel:** $120, 2-day reply, confidence meter, "May profit from feed sales" badge and budget chips.
- **Brief composer:** species, phase, current feed, symptom checklist and a summary of what the nutritionist will see.
- **Reply card:** suggestion chip, explanation, conflict ribbon and `Preview ration`, `Second opinion`, `Dismiss`.
- **Ration preview:** a two-column before/after table (ingredient, amount, cost, protein/energy, copper), a hard block when copper is unsafe with the safe limit, and a feed-inventory check.
- **Consult tracker:** pending, due day, brief quality and the reply notice.

Primary flow: notice FCR drift -> inspect nutrition -> consult -> weigh conflict -> preview ration (copper gate) -> apply or decline -> watch FCR.

## Data and server needs

- Add a `nutrition` projection to `TurnContext`: per-herd ration lines, FCR trend, phase, mineral levels, copper status and safe limit, plus feed inventory by product.
- Add `consultations` with specialist, arrival day, suggestion, confidence, conflict, `adviceApplied` and budget used; add consultation IDs to `entity-options.ts`.
- Expose `apply_advice` as a typed follow-up on a consult rather than a free-text id field.
- Add a `RationPreviewView` to `protocol.ts` that renders the engine's bounded recommendation and copper gate without recomputing it in the browser.
- Include `counterparties` standing from `state.reputation` (skipped by `records.ts`).

## Accessibility

- Copper bands use text plus a gauge and are announced with the numeric level.
- Before/after ration tables have row headers and a text summary of the biggest changes.
- Money is dollars; feed amounts carry units; FCR is a labelled ratio.
- Reply arrival is announced in a live region.
- Reduced motion removes chevron animations; the FCR trend has a table alternative.
- Forms keep species/phase first and collapse advanced mineral rows.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can consult, preview a ration change and apply or reject it with a recorded reason.
- [ ] Advice alone never changes FCR, feed or herd state.
- [ ] The conflict of interest is visible before a product recommendation is accepted.
- [ ] An unsafe copper ration is blocked with the numbers, regardless of the advice.
- [ ] Feed cost and inventory update exactly once after applying.
- [ ] The pending consult, due day and reply notice are inspectable.

## Core dependencies (out of scope)

- Feed composition, FCR production response, mineral metabolism and copper toxicity thresholds are engine-owned; the UX displays their model and does not invent a second one.
- The full ration optimiser and feed catalog are core systems; the preview reads their values.
- Whether the conflict should force a second opinion is a core rule; the UX can only surface and encourage it.

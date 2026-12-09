# Local CSA certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-05-local-csa.md` against the current FarmBench dashboard.

## Verdict

Partially supported: the certification can be applied for and its status read through More Tools and the inbox, but there is no buyer directory, requirement badge or outlet-restricted premium line - the exact misunderstanding this prompt exists to prevent is unaddressed.

## What the prompt asks for

- Present local CSA as a 12% premium that applies only at outlets requiring certification; make that restriction the central lesson.
- Make the buyer directory the heart of the feature: outlet, whether it requires certification, which one, and what premium it pays.
- Let the player enrol, keep records, pass audit and see the premium on eligible sales only.
- Prevent "I have the badge, so every buyer pays more".
- Keep status, records, audit, suspension and eligibility visible and recoverable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Local CSA status | no | partial | partial | `get_certifications` output in `InboxCard`; no CSA card |
| Apply with restricted-premium explanation | partial | partial | partial | Generic `apply_certification` form; no premium-restriction copy |
| Buyer directory with requirement badges | no | no | no | No buyer or market directory UI exists; `shop-dialog.tsx` is a purchase shop only |
| Sale preview premium only if eligible | no | no | no | `sell` / `sell_product` forms show no certification column or premium line |
| Reason when premium absent | no | no | no | No eligibility data in `TurnContext` |
| Audit / suspension persistent | partial | partial | no | Inbox and deadlines text; no persistent panel |

## Gaps

- The dashboard has no buyer directory at all, so the central lesson has no home.
- `TurnContext` exposes no buyer requirements or certification premiums; `products[]` is just id/name/category.
- The sale action dialog does not show base price versus premium, so a player cannot learn from a non-requiring buyer.
- Certification status is only readable as free text in the inbox.
- The application form cannot explain that the badge is outlet-restricted.

## Proposed UX

Add a **Market → Buyers** directory: rows with buyer name, channel type, crops accepted, a "Requires certification: Local CSA" badge and the premium it pays, plus a filter "Pays local CSA premium" with a result count. The **Local CSA card** shows badge, 12% premium, fee, records complete, audit risk, status and next action. Applying opens a dialog with acres, fee preview, records required, audit chance and the sentence "The premium applies only at outlets that require this certification." At sale, the **Sale preview** shows base price, a separate "Local CSA premium +12%" line when the outlet requires it, and when it does not: "This buyer does not require certification, so the premium does not apply." If an outlet's requirement cannot be resolved, show "not eligible" with a neutral explanation - never an optimistic premium.

## Data and server needs

- `TurnContext` buyer projections: `buyers[]` (`buyerId`, `name`, `channel`, `acceptedCrops[]`, `requiredCertifications[]`, `premiums[]`, `requirementResolved`), and `certifications[]` for local CSA status.
- Sale preview needs a per-outlet `premiumLines[]` and `ineligibleReason` so the UI displays the actual outcome.
- Outlet requirement resolution and premium settlement are core/catalog-owned; the server should publish the resolved result, including "unresolved".
- Optional `GET /api/sessions/:id/market/buyers` in `manager.ts`.
- Redaction: seeds only; buyer requirements are public.

## Accessibility

- Buyer eligibility is text plus badge, never colour alone; the directory is a keyboard-navigable table.
- Premiums are separate lines with units and tabular figures.
- Filters have clear labels and results counts.
- Audit deadlines appear in the event rail and can be revisited.
- Reduced motion removes card transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can identify which buyers require certification and pay the local CSA premium.
- [ ] The 12% premium appears only on eligible sales, with a reason when it does not.
- [ ] The fee and obligations are shown before applying.
- [ ] Records with evidence gate the premium and explain what is missing.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] An unknown outlet requirement is treated as not eligible, never optimistically.
- [ ] Duplicate applications never charge twice.

## Core dependencies (out of scope)

- Outlet requirement resolution and premium settlement are core/catalog-owned; the UI must display the actual outcome, including when an outlet's requirement cannot be resolved.
- Audit draws and transition accounting are engine-owned.

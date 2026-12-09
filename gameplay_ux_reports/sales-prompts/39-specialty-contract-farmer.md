# Specialty contract programmes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/39-specialty-contract-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Every specialty verb exists as an engine tool and is reachable through the Guided Farm's "More tools" index or the Manual tool browser, but there is no programme board, lot passport or gate checklist, so the premium-versus-downgrade story is never visible as a whole.

## What the prompt asks for

- A programme board with premium range, open/closed state, deadline and an eligibility badge.
- A programme detail view: specs, off-type tolerance, isolation distance, cleanout hours, required documents, delivery window and failed-lot price.
- A lot passport with stamped programme identity and four gate rows (documents, cleanout, isolation, off-type), each showing measured value vs requirement and a fix action.
- Document filing, cleanout evidence, sampling and isolation recording as first-class actions.
- A settlement preview with programme premium, clamped discount and net, plus a side-by-side commodity comparison, followed by a confirmation.
- A settlement ticket and journal line that reconcile to the preview, with the downgrade reason preserved.
- A failed lot pays commodity less a capped discount, never a mystery or a silent no-op.
- Read-only lot identity: no control may rewrite stamped identity or caller marks.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse programmes with premium, deadline, documents | no | partial | no | `get_specialty_terms` appears only as a specialist entry in `tool-index-dialog.tsx`; no programme list or board exists |
| Read full programme terms | partial | partial | no | Read tool text lands in the inbox (`journal-panel.tsx`, `inbox-card.tsx`); no terms table |
| File required documents | partial | partial | no | `file_specialty_document` specialist form in `action-dialog.tsx`; contract id comes from `records-dialog.tsx`, document type is free text |
| Record cleanout evidence | no | partial | no | No cleanout action in `action-catalog.ts`; `clean_implement` is only a raw Manual tool |
| Sample off-type / record isolation | partial | partial | no | `sample_lot` and `record_isolation` specialist forms; results only as code/message |
| Deliver and settle with a premium/discount preview | partial | partial | no | `settle_specialty_contract` form plus dry-run `PreviewResults`; no premium or commodity comparison |
| Settlement ticket that reconciles | no | no | no | `TurnResultView.results` in `protocol.ts` carries only name/code/message; mutating sale results never enter the inbox |

## Gaps

- `GameScreen.tsx:193` builds actions from `action-catalog.ts`; specialty verbs fall into the specialist fallback at `action-catalog.ts:624`, so they are humanized buttons inside `ToolIndexDialog`, not a Market surface.
- `deriveInputs` in `action-catalog.ts:544` only surfaces required schema keys plus a small `extraInputs` list. Optional but decisive fields (delivery day, price signal, quantity caps) never render in the Guided dialog.
- `programmeId` has no entity option: `entity-options.ts:41` only maps context collections and `records.ts` records, and programmes live in the catalog, not farm state, so the player must type an opaque id.
- The lot passport does not exist. `context.inventory` is aggregated per product by `observation.ts:113` (lots, value and quantity only), losing lot id, grade, quality and stamped identity.
- There is no premium-versus-commodity comparison, no clamped-discount line and no downgrade explanation anywhere in `journal-panel.tsx` or `preview-results.tsx`.
- `suggestions.ts:24` only knows harvest, plant, feed and generic alerts; it never suggests sampling, cleanout or document filing.
- AIScreen is a job launcher and raw log viewer (`AIScreen.tsx:48`); the run transcript in `RunDetail.tsx` lists tool names and error codes, not the model's gate results.

## Proposed UX

- **Guided Farm, Market board.** Add a `Market` card beside the existing chores with tabs: Specialty, Contracts, Direct, Elevator, Auctions, Credits, Services. Each tab is a data-driven list; Specialty shows programme cards with crop icon, premium range, deadline countdown, a documents chip and an eligibility badge.
- **Programme detail** (sheet opened from a card). A terms table renders every published value as a labelled row with units and a "what this buyer checks" explainer. A primary `Prepare a lot` button opens the lot passport; `Deliver` is disabled with a reason until a lot is chosen.
- **Lot passport** (per inventory lot). Header: crop, variety, quantity, unit and a read-only identity stamp. Four gate rows (Documents, Cleanout, Isolation, Off-type) each show an icon plus word (Pass / Missing / At risk), the measured value, the requirement and one action button (`File document`, `Start cleanout`, `Choose another bin`, `Take sample`).
- **Cleanout wizard.** Step list of machines and bins with hours per item, a running total against the requirement and an evidence log; confirm creates the work order and returns to the passport.
- **Settlement preview.** Two columns: programme (gross, premium line, clamped discount with a ceiling note, net) and commodity (base price, grade discount, net). A text summary states the difference. `Deliver` opens a confirmation step; `Sell as commodity` is always present.
- **Ticket and journal.** After confirmation, an inbox ticket shows programme, lot id, quantity, premium, discount, net and a link back to the passport; the journal line repeats the same numbers.

Primary flow: Market board -> Specialty tab -> programme card -> terms -> `Prepare a lot` -> passport gates -> fix one gate -> `Deliver` -> preview -> confirm -> ticket -> journal.

## Data and server needs

- `context.observation` already contains the engine's `sales` slice, including `saleableLots` with lot id, grade, moisture, protein, spot quote and `buyerTerms` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`). Add a typed `sales` field to `TurnContext` in `protocol.ts:647` and project it in `observation.ts:203`; this is projection work, not new engine data.
- Add a `specialty` projection (programmes with terms, contracts with filed documents, lot gates) to `TurnContext`, or expose `get_specialty_terms` output as structured data instead of inbox text.
- Add programme and contract labels to `records.ts` so the Guided form can offer selects rather than free-text ids.
- Extend `TurnResultView` in `protocol.ts:681` with a structured `details`/`receipt` per result (or capture market-mutation results into the inbox like informational results at `manager.ts:828`). Without this, the ticket cannot reconcile to the preview.
- Keep the existing dry-run `preview` route (`manager.ts:669`); it already returns primitive details for markets-domain tools.

## Accessibility

- Keyboard path: Market tab -> programme card -> terms -> passport gate -> action -> preview -> confirm, with a visible focus ring and focus trapped in each dialog (`useFocusTrap` already exists).
- Gate states use icon plus text, never color alone; measured values always carry units and tabular figures.
- The settlement comparison is a table with a one-line text summary, not a chart.
- Reduced motion disables any premium-badge or ticket-stamp animation.
- Provide a glossary tooltip for identity-preserved, off-type and cleanout.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A programme can be browsed, read and prepared for without typing an opaque programme id.
- [ ] Each gate shows measured value, requirement and the action that fixes it before delivery.
- [ ] Delivery shows programme premium, clamped discount, net and the commodity alternative before confirmation.
- [ ] A downgraded lot explains the failed gate and never displays the programme premium.
- [ ] The ticket reconciles exactly to the preview, and a failed delivery leaves the lot saleable elsewhere.

## Core dependencies (out of scope)

- Exact programme terms, premium ceilings, tolerance percentages, isolation distance, cleanout hours and failed-lot pricing come from the engine and catalog; the UI renders published values.
- Persisted document-filing state and multi-year programme contracts depend on the core contract model.
- Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and returned result.

# Flower culls, compost and waste - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/60-flower-cull-compost-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `collect_waste`, `donate`, `manage_manure` and the flower cull/clearance sale path exist as generic forms, but there is no Cull Tray, compost windrow card, waste ledger or donation block card in the dashboard.

## What the prompt asks for

- A Cull Tray after harvest with one row per cull lot: crop, bunches, grade badge, reason chips and route buttons.
- Compost and waste routing with a preview of disposal cost, feedstock added and finished-compost estimate.
- A compost windrow card: feedstock tonnes, turns, cure days, expected finished compost and a labelled progress bar.
- A waste ledger with amount, reason and due day, plus the standing hit if unpaid.
- A donation dialog that blocks cull and unsound flowers with a quiet explanation.
- A sale-attempt block card: "This is a cull lot. Market buyers won't take it." with Compost and Dispose actions.
- Journal entries for every route and block, and unchanged cash/inventory/standing after a failed attempt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See cull lots after harvest | no | no | no | Inventory aggregated in `src/_elysia/app/src/sessions/observation.ts:113`; no cull tray |
| Route to compost | partial | partial | no | `manage_manure` build/turn/apply compost (`src/farmbench/tools/registry/manure-storage.ts:90`) via "More tools" |
| Dispose to waste | partial | partial | no | `collect_waste`; `dispose_expired_finished_good`; `get_waste_status` |
| Donate sound surplus | partial | partial | no | `donate` (`src/farmbench/tools/registry/community.ts`); generic form only |
| Blocked sale for cull | partial | partial | no | `flower_cull` channel accepts cull (`markets.json`); engine gate in `market-channels.ts:171`; UI shows a code only |
| Waste duties and ledger | no | no | no | `get_waste_status` is a read tool; no ledger panel in `journal-panel.tsx` |
| Compost progress | no | no | no | Windrow state exists in the engine; not projected to the client |
| Route results in journal/inbox | partial | partial | partial | `TurnResultView` envelope (`protocol.ts:681`); server inbox only keeps informational tools (`manager.ts:205`) |

## Gaps

- `GameScreen.tsx` has no Cull & Compost card and `action-catalog.ts` has no disposal verb; all routes are hidden in the "More tools" index.
- The dashboard cannot show cull reasons, grade or soundness because `TurnContext.inventory` (`observation.ts:113`) keeps only product, unit, quantity and value.
- There is no windrow projection, no waste-duty projection and no donation eligibility data in `TurnContext` (`protocol.ts:647`).
- `journal-panel.tsx` shows raw envelope codes, not "Composted 42 cull bunches - 18 cure days left"; there is no cost preview before routing.
- The catalog currently publishes a paying `flower_cull` buyer, so a blanket "market buyers won't take cull" card would be dishonest; the UI must render the real cull quote and only block where the engine blocks.
- No block card with a redirect action when a donation or sale is refused.

## Proposed UX

- **Cull Tray card** on the Guided farmstead: one row per cull lot with crop, bunches, grade badge, reason chips (damage, disease, zero vase life) and three route buttons (Compost, Dispose, Inspect).
- **Route dialog**: preview of disposal cost, feedstock tonnes added, expected finished compost and the waste-duty cost if left unmanaged; Confirm is the only write.
- **Compost windrow card**: feedstock, turn count, cure days remaining, expected finished compost and a progress bar with text stage labels ("2 of 4 turns, 18 of 30 cure days").
- **Waste ledger tab** in the journal: each duty line with amount, reason, due day and a "Pay now" action.
- **Donation dialog**: eligible lots only; cull/unsound rows are disabled with "Cull and unsound flowers cannot be donated - compost them instead".
- **Block card**: for a refused sale or donation, show the reason plus the valid route buttons.
- **Primary flow**: harvest -> Cull Tray appears -> inspect a lot -> choose Compost -> preview -> confirm -> journal entry and updated windrow -> apply compost from the field screen later.

## Data and server needs

- Add `CullLotView` to `TurnContext`: `lotId`, `cropId`, `productId`, `bunches`, `grade`, `reasonCodes`, `soundPortionPct`, `donationEligible`, `saleBlockedReason`, `cullQuoteCentsPerUnit`, `disposalCostCents`.
- Add `CompostWindrowView`: `windrowId`, `feedstockKg`, `turns`, `cureDaysLeft`, `expectedFinishedKg`, `stage`.
- Add `WasteDutyView`: `id`, `amountCents`, `reason`, `dueDay`, `standingPenalty`.
- Add a `RoutePreview` to `PreviewResult.details` for `manage_manure`/`collect_waste`/`donate` (cost, feedstock, expected compost); these tools live in dry-run-capable domains, so preview can work.
- Ensure route and donation envelopes include `enablingTool` and `reason` so the UI can render a next action without guessing.
- Reads can ride on `GET /api/sessions/:id`; no new write route is needed.

## Accessibility

- Keyboard path: Cull Tray -> lot row -> route button -> preview -> confirm, with focus management and no drag-only interaction.
- Grade and route state use icon plus text, never colour alone.
- Compost progress is announced as text, not only a bar; the waste ledger is a real table with headers and row summaries.
- Plain language: "cull" is explained as "flowers too damaged or old to sell"; money uses tabular figures.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A cull lot is marked unsellable wherever it appears, and any actual cull buyer is shown with its real quote.
- [ ] Unsound flowers cannot be donated, and the block explains why with a next action.
- [ ] Compost feedstock and expected finished compost are shown before and after routing.
- [ ] An unmanaged cull lot shows its pending waste cost before it is charged.
- [ ] A failed route or blocked donation leaves cash, inventory and standing unchanged.

## Core dependencies (out of scope)

- Finished-compost share, turn count, cure days and waste-duty amounts are engine calibration.
- Whether a flower-cull waste duty kind exists is an engine/catalog rule; the current catalog also publishes a cull buyer, so the UI must follow published truth.
- Food-safety soundness rules and donation eligibility are engine truth.
- Compost nutrient content and field application limits come from the soil systems.

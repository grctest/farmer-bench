# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-03-biogas-digester.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - build, settle and digestate application exist as generic tools and the herd head count is visible, but the head-gate dialog, digester card, digestate inventory card and NAV story are not built.

## What the prompt asks for

- Build a digester only when the herd is large enough, and feel the gate honestly (current head vs required).
- See the flat annual revenue settle once per year, with a receipt and a duplicate explanation.
- Handle digestate as a real byproduct: a lot, a value and a field application preview.
- Keep the digester on the books as NAV without double-counting.
- Learn the difference between a capital asset and an annual cash flow.
- Compare energy options once two different sites exist.
- Every rejection is specific and offers a next action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd head count visible | yes | yes | no | `farm-board.tsx` herd tiles show `head`; `holdings-card.tsx` sums by species |
| Head gate before build | partial | partial | no | `build_digester` has no inputs; the server rejection is explained in the journal (`language.ts`) |
| Build digester | yes | yes | partial | `build_digester` specialist tool (`diversification.ts:326`) |
| Settle annual revenue | yes | yes | partial | `settle_biogas_revenue` specialist tool |
| Digester card / NAV record | no | partial | no | NAV is a header badge (`PlayScreen.tsx`) or HUD line; no digester entry |
| Digestate inventory and value | no | partial | no | Inventory is aggregated by product in `holdings-card.tsx` |
| Digestate application preview | partial | partial | no | `apply_digestate` specialist form; `PreviewResults` shows changed sections |
| Compare energy options | no | no | no | No compare surface |

## Gaps

- The head requirement is discovered only by failing: no dialog shows "You have 64 head; the digester needs 100" with a herd link.
- There is no digester card with condition, settlement due date, last payment or digestate on hand; the structure is only an id in `records-dialog.tsx`.
- Digestate is indistinguishable from other inventory in `holdings-card.tsx`; kg, value and field-application readiness are not shown together.
- The `apply_digestate` form does not preview N/P/K contribution or handling cost in a digestible way (`preview-results.tsx` only lists changed sections).
- NAV change after building is not attributed: the header number moves with no "Digester +$20,000" line.
- Duplicate build/settlement produce server codes, not a specific sentence with a receipt link.

## Proposed UX

- **Shop > Energy card** for the digester with a herd-requirement chip ("Requires 100 head; you have 64") and a Grow your herd button when short.
- **Head-gate dialog** before the build: current vs required head, capital, expected annual revenue, digestate estimate, and a pass/fail state in text plus icon.
- **Digester card** in holdings: condition, settlement due date, last payment, digestate inventory and the next enabling action.
- **Digestate card**: kg on hand, estimated value, and an Apply button opening a field picker with an application preview (kg, N/P/K, field, handling cost).
- **Settlement receipt** in the inbox: annual payment, already-settled state, ledger line.
- **NAV line** in the "Since last turn" card: "Digester added $20,000 to NAV" so the capital asset is attributed.
- Primary flow: herd panel -> Energy card -> head gate -> build (preview + confirm) -> digester card -> settle -> digestate card -> apply -> field nutrient card updates.

## Data and server needs

- `TurnContext.herds` already carries head; surface the digester's head requirement from the tool schema/result so the gate can be shown before the call.
- Project digester state (condition, settledYear, annualRevenueCents, digestateKg) from `state.extendedSystems?.diversified` into a `DigesterView` in `src/_elysia/app/src/protocol.ts`.
- Project digestate lots from `state.inventory` with product, unit, kg and value into the inventory view rather than only an aggregate.
- `finance.navCents` already exists; add a NAV delta breakdown so the build can be attributed in the "Since last turn" card (`src/_astro/src/game/feedback.ts`).
- Reuse `POST /api/sessions/:sessionId/preview` for the build and digestate application; keep seed redaction.

## Accessibility

- Head count, payment and digestate are announced with units; the head-gate state uses text plus icon, not color alone.
- Keyboard path through build, settle and apply; dialogs use `useFocusTrap`.
- Reduced motion keeps the map marker static; numbers are tabular.

## Acceptance criteria

- [ ] A student can see why a digester is locked or available from the herd count alone.
- [ ] Building shows capital and NAV change, with no double-count.
- [ ] Settlement posts once and a repeat is explained.
- [ ] Digestate is a visible inventory with a field application path.
- [ ] Every rejection is specific and offers a next action.
- [ ] The digester, its NAV and its cash survive save and year boundary.

## Core dependencies (out of scope)

- Herd head count, digestate inventory and soil application must be server-side state.
- Flat revenue cadence and the once-per-year guard are engine rules the UI displays.
- NAV inclusion of the digester and digestate handling costs are core bookkeeping.

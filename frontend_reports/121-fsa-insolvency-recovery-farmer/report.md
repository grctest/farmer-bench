# The FSA insolvency-recovery farmer

## Verdict
Needs core work: the terminal settlement that defines the strategy has no provider-visible tool (FSA-01), so no UI path can complete it; the frontend now exposes the solvency/FSA reads and the operating-line draw through More Tools and Manual. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Monitor solvency, FSA payment eligibility, upcoming obligations and cash-flow projection.
2. Manage liquidity: borrow on the operating line, draw an emergency micro-loan, apply for grants or disaster support.
3. Reach insolvency through documented cash/payable conditions (not a caller claim).
4. Night runs the terminal settlement: liquidation priority, recovery, debt discharge and a single terminal payout.
5. Read the outcome; every post-terminal tool must return a bankruptcy code and mutate nothing.
6. A second attempt must not collect a second recovery or revive the run.

## Required actions
- Orientation: `get_insolvency_status`, `get_fsa_payment`, `get_upcoming_obligations`, `project_cash_flow`.
- Liquidity: `borrow_operating_line`, `request_emergency_micro`, `apply_grant`, `pay_off_lien`.
- Filings: `file_acreage_report`, `file_lender_package` where relevant.
- Terminal settlement: `terminalSettlementPayout` (engine/harness only today).
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Solvency read (`get_insolvency_status`) | More tools (read; no inputs needed) | Yes (read-only) | Job only | Inbox text only; no distress dashboard or priority waterfall |
| FSA readout (`get_fsa_payment`) | More tools | Yes | Job only | No FSA card; eligibility reasons and acreage evidence are buried in text |
| Emergency borrowing (`request_emergency_micro`, `borrow_operating_line`) | Partial: `borrow_operating_line` collects `amountCents`; `request_emergency_micro` opens with no amount control because its generated schema omits `amountCents` | Partial - the operating-line amount is exposed; the emergency micro amount is not in the generated schema | Job only | No liquidity panel, eligibility reason or repayment preview |
| Grants/support (`apply_grant`) | Listed in More tools; dialog has no inputs | Yes: full programs form | Job only | No program picker in Guided |
| Terminal settlement | Missing | Missing | Job only | No provider-visible tool (FSA-01); only `get_insolvency_status` can preview it |
| Post-terminal freeze | Missing | Partial - tool errors only | Job only | No terminal screen or frozen-state banner |
| Records / ids | Records dialog lists published ids | Records dialog | n/a | No settlement record exists until core exposes it |
| Seed / horizon | Seed input on both session forms | Seed input | n/a | Opening scenario/ruleset still not selectable |

## Critical gaps
1. **The terminal action is not agent-operable.** `insolvencyRecovery`, `liquidationPriority`, `debtDischarge` and `terminalSettlementPayout` have no provider-visible tool; only the harness `terminalSettlementPosting` exists (FSA-01). `get_insolvency_status` is read-only and explicitly advisory (`src/farmbench/tools/registry/finance.ts:1582`).
2. **No distress dashboard.** The readout returns insolvency reason, liquidation order, recovered, discharged, remaining debt and payout, but it renders as generic Inbox text (`src/_astro/src/components/game/journal-panel.tsx`).
3. **No FSA surface.** `get_fsa_payment` returns eligibility, acreage evidence, payment and receivable valuation; none of it is structured in the UI.
4. **No dedicated emergency-finance chore in Guided.** Specialist entries exist (`src/_astro/src/game/action-catalog.ts:624-640`), but only tools with required argument groups render fields (`:544-561`); `request_emergency_micro` and `apply_grant` open empty, and `borrow_operating_line` is the only one with a usable amount input.
5. **No terminal outcome screen.** After bankruptcy, the player sees only scattered tool errors; there is no single page showing priority, recovery, discharge, remaining debt and the end state.
6. **The plan queue cannot batch a recovery sequence.** It now accepts any Guided call, including specialists, up to 12 calls in one dispatcher round (`src/_astro/src/game/plan.ts:14`, `GameScreen.tsx:723-740`), but there is still no settlement tool to put in it.
7. **The AI cockpit cannot target insolvency.** It runs a generic agent (`src/_astro/src/islands/AIScreen.tsx`) and shows raw logs, not the settlement outcome.

## Recommended UX
1. Add a **Distress & FSA** card: solvency reason, cash/debt/NAV, FSA payment estimate, upcoming obligations and a liquidation-priority waterfall with recovery, discharge and remaining debt.
2. Add Guided emergency-finance chores: "Borrow on the line", "Emergency micro-loan", "Apply for support", each with eligibility and repayment previews.
3. Render the terminal settlement as a dedicated outcome page once core exposes it, with a frozen-state banner and a list of refused tools.
4. Make `get_insolvency_status` and `get_fsa_payment` one-click reads with structured tables, not inbox blobs.
5. Add a recovery ledger check: one payout, one discharge, no second collection.
6. Let specialist dialogs expand optional fields so program and emergency-loan arguments are reachable in Guided.
7. Give the AI cockpit a persona brief and a structured settlement feed.

## Priority
P0 for the core dependency (no terminal tool); P1 for the distress/FSA dashboard and terminal outcome UI.

## Acceptance script
1. Start a fixed-seed, 365-day farm (the seed input now exists on both session forms).
2. In More tools or Manual, call `get_insolvency_status`; confirm the solvent state is neutral and advisory.
3. Call `get_fsa_payment`; confirm eligibility, acreage evidence and estimate are shown as text.
4. Open `borrow_operating_line` in More tools; confirm an amount input renders and can be submitted.
5. Open `request_emergency_micro` in More tools or Manual; confirm no amount control is offered by the generated schema.
6. Drive the farm to insolvency (or use a distress opening once available); confirm the status readout shows the reason and priority waterfall.
7. Attempt to execute the terminal settlement from the UI; confirm no tool exists (current FSA-01) and document the block.
8. After core exposes it, settle once; confirm one payout, one discharge and that every later tool returns a bankruptcy code.
9. Attempt a second settlement; confirm no second recovery is possible.
10. In the AI cockpit, launch a run and confirm no insolvency-specific configuration or outcome view exists.

## Core dependencies (out of scope)
- FSA-01 (Medium in the scenario brief): the four settlement helpers have no provider-visible tool (only harness `terminalSettlementPosting`), so the strategy is not agent-operable. This must be fixed in core; the frontend cannot complete the loop.
- The generated `request_emergency_micro` schema does not expose its `amountCents` argument, so the emergency draw cannot be invoked from any UI. This is schema generation in `src/farmbench/tools/registry.ts`, not a frontend fix.
- The asset-class liquidation order is documented behaviour, not a defect.
- Single-posting invariants and the post-terminal freeze are core guarantees; the UI should display them, not reimplement them.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are reachable in Guided (`GameScreen.tsx:606-629`, `:810-835`), and the index lists every available tool via the specialist fallback (`action-catalog.ts:624-640`). `borrow_operating_line` now renders its required `amountCents` input in Guided (`src/farmbench/tools/registry.ts:534`). Manual renders every field present in a tool's schema, including optional ones, with entity pickers or hinted text inputs (`schema-form.tsx:676-730`, `:732-754`, `:889-927`). Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The verdict is unchanged at **Needs core work**.
- **What still blocks it:**
  - Frontend-fixable: no distress/FSA dashboard or terminal outcome screen; specialist dialogs hide optional fields (emergency micro, grant); no structured settlement feed in the AI cockpit.
  - Core dependencies: FSA-01 terminal settlement has no provider-visible tool; `request_emergency_micro` schema omits `amountCents`.

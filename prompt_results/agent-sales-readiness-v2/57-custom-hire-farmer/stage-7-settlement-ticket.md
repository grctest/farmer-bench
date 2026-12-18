# Stage 7 - Settlement ticket

Call `record_ancillary_income`; is the engine-derived quote authoritative and are caller-supplied price/units rejected?

## What the design docs say

- `lat.md/finance.md` (Ledger): postings are balanced, and a posting that does not balance is rejected.
- `lat.md/error-model.md` (Tool result codes): handlers return registered codes; an unregistered code must not degrade into `HARNESS_ERROR`.
- `lat.md/tool-catalog.md` (Money and risk): `financeToolEntries` handles money and the payable wall.

## What the code does

`src/farmbench/tools/registry/finance.ts#record_ancillary_income` (2755-3236):

- **Caller price/units:** rejected as authority. The handler reads `rateCents`/`units` only from the matched offer (`:2869-2870`) and echoes supplied values in `ignoredArgs` (`:2856-2858`, `:3231`).
- **Quote authority:** the quote is the agent-posted offer, not an engine market quote (stage 2). On the neighbour market, `quote_custom_job` quotes real engine offers (`custom-job-market.ts:285-318`).
- **Work evidence:** custom work requires a completed harvest order bound to a machine (`completedHarvestWorkEvidence`, `finance.ts:196-224`; gate at `:2884-2897`, `NO_WORK_EVIDENCE`). The evidence is not tied to the offer, the client or the machine hours.
- **Ticket lines:** the result (`:3213-3233`) reports `grossCents`, `recordedCents`, `costCents`, `netCents`, `cappedCents`, `dominanceTripped`, `dominanceBlocked`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `seasonCapCents`, `remainingSeasonCapCents` and `liabilityCents`. There is no structured settlement-ticket object with base/adjustment/premium/fee lines; the lines are flat scalars.
- **Dry run:** the finance domain is dry-run wrapped (`src/farmbench/tools/registry.ts:235-247`, `:844-874`), so the agent can preview a call, but the preview is a state digest plus changed sections (`src/farmbench/tools/dry-run.ts#invokeDryRun`), not a priced ticket.
- **Ledger:** entries are balanced. For the record path, cash delta equals `recorded - costs - liability`, which matches the declared `netCents` (`finance.ts:3078-3150`).
- **Result codes:** every code on the record path is registered (`NO_OFFER`, `LICENCE_REQUIRED`, `NO_WORK_EVIDENCE`, `CAPACITY_EXCEEDED`, `UNKNOWN_NEIGHBOUR`, `ALREADY_SETTLED`, `OK`).

The settlement surface next door is not clean:

- `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` returns `ALREADY_ACCEPTED` (`:343-349`), which is **not** in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (`ALREADY_SETTLED` is at line 152; `ALREADY_ACCEPTED` is absent). At `src/farmbench/runner/dispatcher.ts:1575-1588` an unregistered code is converted into `HARNESS_ERROR` and pushed to `session.harnessErrors`, so a benign repeat-accept is scored as a harness fault.
- `accept_custom_job`'s result (`custom-job-market.ts:508-542`) omits the season-capped `revenueCents`, so an agent that hits the season cap sees `grossCents` from the phase cap, `netCents: 0` and no reason.

## Verdict

Partial. Caller price/units are correctly rejected and the record path posts a balanced, cap-aware settlement. But the quote is self-authored, the ticket is flat scalars rather than a settlement ticket, and the market settlement path emits an unregistered code that the dispatcher turns into a harness error.

## Findings

- F57-09 (high): `ALREADY_ACCEPTED` is unregistered and becomes `HARNESS_ERROR`.
- F57-03 (high): the quote is agent-authored.
- F57-12 (medium): generic work evidence.
- F57-17 (medium): accept-path result omits season-capped revenue.

## Fixes

1. Register `ALREADY_ACCEPTED` in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` (or reuse `ALREADY_SETTLED`).
2. Add a read-only `quote_custom_work` tool that returns offer terms, owner hours, phase/season remaining caps, and expected liability, so the settlement is preceded by an engine ticket.
3. Return a structured ticket (`baseCents`, `capAdjustmentCents`, `costLines[]`, `liabilityCents`, `netCents`, `postings[]`) from both settlement tools.
4. Bind `completedHarvestWorkEvidence` to the offer's client and the order/machine hours, not just to any completed harvest.

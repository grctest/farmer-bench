# Market analyst - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-23-market-analyst.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a paid advice request can be made through a generic tool and its text arrives in the inbox, but the advisor comparison, structured report, freshness window, market desk and outcome journal are missing.

## What the prompt asks for

- Compare the paid analyst with free sources on cost, wait and usefulness.
- Request advice with fee, one-day lag, three-day freshness and owner-hours shown before the charge.
- Read a report with a price outlook, confidence band, basis/contract notes and buyer-reputation guidance.
- Label the report as a forecast, never a guarantee, and mark advice that cannot change a settlement as information only.
- Check freshness and refuse to apply a stale report, offering a fresh request.
- Act on the report through a pre-filled marketing dialog (sell spot, co-op contract, direct/CSA, food hub).
- Review whether the advice beat simply selling at request time; show buyer standing and what it changes.
- Handle no cash, wrong phase, duplicate request and a charged-but-missing report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare advisors on cost, lag, accuracy | no | no | no | No advisor tray anywhere; `records-dialog.tsx` lists ids only |
| Request advice with fee, lag and owner-hours preview | partial | partial | no | `get_advice` is a "More tools" specialist (`action-catalog.ts:624-640`); the form is schema-derived (`schema-form.tsx`), and observe is not a dry-run domain (`registry.ts:218-230`) |
| Read the report | partial | partial | no | Delivered signals land in `InboxCard` as text plus raw JSON (`inbox-card.tsx`), after `manager.ts` captures informational results (`manager.ts:828-861`) |
| Confidence band and forecast labeling | no | no | no | No structured advice fields in `protocol.ts`; inbox renders free text |
| Freshness countdown and stale lock | no | no | no | Expiry exists in the engine signal payload but is not projected to the UI |
| Act on the report with a pinned marketing dialog | no | partial | no | `sell_product`, `manage_markets` and `sign_marketing_contract` are tool-browser entries; there is no link from an inbox entry to a pre-filled form |
| Buyer reputation card | no | no | no | `records.ts` skips `reputation` (`records.ts:15-29`) |
| Marketing journal: advice versus sale price | no | no | no | Journal entries are turn logs stored in localStorage (`language.ts:66-153`); the delta card shows only cash (`feedback.ts:76-114`) |

## Gaps

- There is no advisor tray, no card per source, no accuracy/bias/conflict display and no second-opinion path.
- The fee and lag cannot be previewed: `get_advice` is a paid read (`readOnly: false`) but lives in observe, so Preview returns `DRY_RUN_UNSUPPORTED`.
- No owner-hours exist in `SessionView` or `TurnContext` (`protocol.ts:551-578`, `647-671`), so the "0.25 owner-hours" cost cannot be shown at all.
- The inbox entry is a text blob with raw JSON; there is no headline, confidence band, freshness chip or "what this does not guarantee" footer.
- A stale read is only discovered by invoking `get_advice` again with `adviceReadId` and reading `STALE_ADVICE` in the inbox; there is no proactive disable.
- No market desk, marketing decision dialog or buyer standing card, and no sale-versus-request comparison.

## Proposed UX

- **Advisors tray** in a new Market desk: three cards side by side - Market analyst ($500, 1-day wait, 3-day useful window, accuracy band, "no conflict of interest" badge), Extension bulletin (free, 3 days, solid), Neighbour coffee (free, 1 day, noisy, 0.25 owner-hours). Cards are a keyboard-navigable list read in a stable order: cost, wait, accuracy.
- **Request dialog**: topic picker, commodity, a total-cost line ("$500 + 0.25 owner-hours · answer in 1 day · useful for 3 days"), and a confirm button that states the total.
- **Pending card** with a countdown and a cancel option before delivery.
- **Report reader**: headline, price outlook with a confidence band ("likely between $4.20 and $4.85"), a "what could change this" list, basis/contract notes, buyer-reputation notes, a plain "what this does not guarantee" footer and a freshness chip ("fresh, 3 days left" / "use today" / "stale, request again" with the date).
- **Act on it** buttons open a pre-filled marketing dialog (sell spot, co-op contract, direct/CSA, food hub) with the report pinned beside the price table; stale reports have the apply buttons disabled plus a fresh-request action.
- **Marketing journal**: each decision with source, advice, price at request, price at sale and the difference.
- Primary flow: lot ready → open Advisors → compare → request with total cost → inbox report → act or hold → journal review.

## Data and server needs

- `TurnContext` / protocol: `AdviceSourceView` (id, kind, accuracy band, bias band, costCents, lagDays, ownerHours, conflictOfInterest, coveredBySubscription), `AdviceSignalView` (signalRef, topic, value, errorBand, observedAt, expiresAt, signalExpiry, accuracy, decisionUsable, advisoryOnly), market quotes/channels, buyer standing band, and a sale history for outcome comparison.
- Owner-hours budget and usage in `SessionView` or `TurnContext`; today neither carries it.
- Routes: `GET /api/sessions/:id/advisors`, `GET /api/sessions/:id/advice`, `GET /api/sessions/:id/market`; advice requests can keep using the turn route, but the metadata preview needs its own endpoint because observe is not dry-runnable.
- Redactions: `records.ts` skips `market` and `reputation` (`records.ts:15-29`), so these must be explicit projections, not pulled from Records; `TurnResultView` needs a data summary so the fee charge is visible in the journal.

## Accessibility

- Comparison tray reads each card in order (cost, wait, accuracy) with arrow-key navigation.
- Confidence bands are words as well as bars ("likely between ...").
- Freshness uses text plus the exact date, never color alone.
- Every price shows cents and unit; charts have table alternatives; focus is trapped in the request and marketing dialogs.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The paid analyst is comparable with the free sources on cost, wait and usefulness.
- [ ] The fee and one-day lag are shown before the request and charged exactly once.
- [ ] The report is labeled a forecast with a confidence band, and a stale report cannot be applied.
- [ ] The marketing journal shows whether the advice beat the price at request time.

## Core dependencies (out of scope)

- The accuracy/bias draw and the quality of the generated forecast.
- Price-spike, supply-shock, basis and buyer-standing data in the market simulation.
- Settlement support for advanced instruments (HTA/options) where not modeled.
- Owner-hours accounting and the scheduler's night delivery.

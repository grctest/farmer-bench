# Collateral and lien release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-07-collateral-lien.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Pledge, payoff and release tools plus lender deadlines exist, and blocked sales return a lien error, but the borrowing base, pledged badges, covenant strip and release card are absent.

## What the prompt asks for

- A `Money desk` → `Lender` section with borrowing base, outstanding and headroom, plus a `Covenants` strip.
- A `Pledged` badge on every holding card and on every sale screen for a pledged lot.
- A pledge wizard previewing eligible value, advance rate, headroom gained, assets locked and how to get them back.
- A blocked-sale card in plain words with `Release lien`, `Pledge another asset` and `Cancel sale`, identical at every sale outlet.
- A covenant strip with seven plain-language tests, `You: X / Limit: Y`, a status pill and `What to do`.
- A release wizard showing payoff needed, resulting base and one confirm; a receipt for payoff, remaining debt and cleared pledge.
- A guarantee quote with fee comparison, and standing shown as `Trusted` / `Neutral` / `Strained`.
- `Records > Lender` pledge/release history with ledger links.
- An AI cockpit `Lender cockpit` with base, pledged ids, covenant tests and replayed pledge/release calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Borrowing base / outstanding / headroom | no | no | no | Observation `lender` slice exists (`observe.ts:2945`) but is not projected in `TurnContext` |
| Pledged badge on holdings / sale screens | no | no | no | `HoldingsCard` shows inventory/machines/workers/housing only; no lien badge |
| Pledge preview | no | partial | no | `pledge_collateral` is a generic Manual tool; `ActionDialog`/`SchemaForm` shows schema fields only |
| Blocked sale card with release path | no | partial | no | `SALE_REQUIRES_LIEN_RELEASE` appears as generic error text via `explainCode`; no `Release lien` link |
| Covenant strip | no | no | no | Covenant deadlines exist (`lender:covenant` → `get_lender_status`) but only as a deadline chip |
| Release wizard + receipt | no | partial | no | `pay_off_lien`, `release_lien` tools; result text in last-turn card |
| Guarantee quote / standing labels | no | partial | no | Generic tool output; no comparison UI |
| Records > Lender | no | partial | no | `RecordsDialog` flat list (pledge/loan kinds), copy id only |
| AI lender cockpit | no | no | partial | `AIScreen`/`RunDetail` log and transcript only |

## Gaps

- `GameScreen` has no Lender section and no covenant strip; `action-catalog.ts` has no pledge or release verbs.
- `HoldingsCard` and the market sale actions do not read lien state, so a pledged lot looks sellable until the engine rejects it.
- `TurnContext.finance` (`protocol.ts:607`) is cash/debt/operating line/NAV only; no borrowing base, pledged asset ids, covenant results or guarantee fee.
- `ActionDialog` cannot preview the pledge's effect on headroom or list the assets that become unsellable.
- The blocked-sale error is a code string, not a structured reason with an enabling tool; `explainCode` falls back to a generic sentence.

## Proposed UX

- **Lender card** in the Money desk: three numbers (`Borrowing base`, `Outstanding`, `Headroom`) over a stacked bar (`pledged value`, `used`, `free`), with `Pledge`, `Borrow`, `Guarantee` and `View status` buttons.
- **Pledged assets list**: icon, description, eligible value, pledge day, lender, `Release`/`View`. Empty state explains what pledging does.
- **Covenant strip**: seven rows with plain names, `You: 1.05 / Limit: 1.2`, `Pass`/`Watch`/`Breach` pill, `What to do`, and `Consent` where relevant.
- **Pledge wizard**: asset picker with eligible value, preview of new base/headroom, and a prominent warning that the asset cannot be sold until release.
- **Release wizard**: outstanding loan, payoff needed, source of funds, resulting base and one confirm; receipt afterwards.
- **Blocked-sale card**: reused inside every sale dialog: `This lot is pledged to {lender}. Release the lien before selling.` Buttons `Release lien`, `Pledge another asset`, `Cancel`.
- **Primary flow**: (1) see headroom; (2) pledge a lot and preview; (3) confirm; (4) badge appears; (5) try to sell and hit the blocked card; (6) pay down and release; (7) badge clears and the sale reopens.

## Data and server needs

- Add a `lender` projection to `TurnContext`: borrowing base, outstanding, headroom, advance rates, pledged assets (id, kind, value, pledge day), covenants (name, current, limit, status, remedy), review day, guarantee fee and standing band.
- Expose `SALE_REQUIRES_LIEN_RELEASE` as a structured error `{ code, message, assetId, lenderId, enablingTool }` in `ToolEnvelopeSummary` and `PreviewResult`.
- Include pledge ids and lien state in `EntityRecordView` detail so `RecordsDialog` and entity pickers can name them.
- Include covenant/review/line deadlines in the Guided journal with `enablingTool`.
- Redaction: hide internal scoring coefficients; keep thresholds and current values visible.

## Accessibility

- The borrowing-base bar carries exact numbers and a text summary, not colour alone.
- Covenant status is a word (`Pass`, `Watch`, `Breach`) with an icon.
- Asset badges read `Pledged to {lender}` in the accessible label.
- Tables are real tables with headers; long values wrap.
- Keyboard path asset → pledge → confirm, focus returned to the pledged row; reduced motion keeps the bar update instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a pledged asset cannot be sold and how to get it back.
- [ ] The borrowing base and headroom are visible before a pledge or draw.
- [ ] Every blocked sale names the lien and offers a release path.
- [ ] Covenant tests show current value, limit, status and remedy in plain language.
- [ ] A pledge or release posts exactly once, with a receipt.
- [ ] The AI cockpit can replay a pledge and release without changing the farm.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, advance rates and guarantee pricing are engine-owned.
- The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them.
- Lien status must be queryable per asset so badges and sale guards agree everywhere.
- Release must remain payoff-gated in the engine.
- A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed for the blocked-sale card.

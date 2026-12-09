# Identity-preserved settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/25-identity-preserved-settlement-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Specialty contract tools and contract records exist in Manual, and the engine publishes IP lot premiums, but there is no contract card, gate checklist, conformance badge or settlement preview anywhere.

## What the prompt asks for

- A specialty contract card with buyer, premium per bushel, cap, delivery window and a four-row gate checklist.
- Gate rows for cleanout, isolation, off-type sample and refuge, each with requirement, your value, met/unmet chip, attached evidence and a fix button.
- A lot conformance badge: Conforming, At risk or Failed, with the deciding gate.
- A settlement preview with gross, capped premium, failed-lot discount, fees and net.
- A settlement receipt that tells which gate decided the final price.
- Warnings for a capped premium, exceeded off-type tolerance and missing cleanout evidence (`0/0 is not proof`).
- A fail-closed promise: the UI never shows premium for a lot with any red gate.
- Empty state, journal/inbox results linked to the contract and lot.
- An AI cockpit view of each gate checked and any that the model missed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialty contract card with gates | no | no | no | No card; `sign_specialty_contract`/`get_specialty_terms` are specialist tools in `tool-index-dialog.tsx` |
| Gate row with requirement, value, evidence, fix | no | partial | no | `file_specialty_document` and `settle_specialty_contract` are generic `SchemaForm` fields; no checklist or evidence state |
| Lot conformance badge | no | no | no | `sales.credentials.identityPreserved` (`lotId`, `programmeId`, `premiumCentsPerBu`, `enablingTool`) exists in `src/farmbench/engine/observe.ts:1749` but is unrendered |
| Settlement preview with capped premium | no | partial | no | `PreviewResults` shows code, changed sections and primitive details only (`src/_astro/src/components/play/preview-results.tsx`) |
| Settlement receipt explaining the deciding gate | no | no | no | Inbox text blob is the only result (`InboxEntryView.text` in `manager.ts`) |
| Fail-closed premium display | no | no | no | No premium is displayed at all, so the honesty rule is untested |
| Journal/inbox link to contract and lot | no | no | no | `JournalPanel` lists inbox text without entity links |

## Gaps

- `TurnContext` exposes no specialty-contract or gate slice; contract ids appear only in `RecordsDialog` (`records.ts` maps `contracts` to `contract`).
- `action-catalog.ts` has no specialty verbs and `SelectedEntity` has no contract target type.
- `ActionDialog` cannot render a gate checklist or a conformance badge; `PreviewResults` cannot render a settlement waterfall.
- No settlement receipt surface exists beyond the inbox prose.
- There is no fail-closed UI guarantee because no premium is ever displayed before settlement.

## Proposed UX

- **Specialty contract card** (Guided Farm, Market group): buyer, crop, `Premium +$0.45/bu (cap $0.60)`, delivery window and four gate rows.
- **Gate row**: name, requirement (`50 m isolation`), your value (`32 m`), `Met`/`Unmet` chip with icon and word, evidence chips, and a `Fix` button that opens the enabling form prefilled.
- **Conformance badge** on the linked lot card: `Conforming`, `At risk` or `Failed - off-type 3.4% > 2%`.
- **Settlement preview dialog**: gross value, premium line with a cap note, discount if any gate is red, fees and net. `Settle` is disabled while a red gate exists, with the reason and a `Blend down and resample` option.
- **Settlement receipt** (drawer): header with contract and lot; a line per gate (`cleanout 4/4 h met`, `isolation 32/50 m unmet`), the pricing decision and the final net.
- **Empty state**: `No specialty contracts yet. Buyers post them in the Market.`
- **Primary flow**: Market -> Specialty -> offer -> read gates -> sign -> fix gates -> sample -> settle -> receipt.

## Data and server needs

- Add a `specialtyContracts` projection to `TurnContext`: contract id, buyer, crop, premiumCentsPerBu, capCentsPerBu, window, status, gates (`id`, `label`, `requirement`, `value`, `met`, `evidence`), `enablingTool`.
- Expose `sales.credentials.identityPreserved` and the chain/credential slices already in `observe.ts`.
- Return structured settlement lines (gross, premium, cap, discount, fees, net, deciding gate) from `settle_specialty_contract` into the inbox `details` and a receipt view.
- Keep contract ids addressable from records (`records.ts` already emits `contract` kinds).
- Redaction: keep tolerance tables and premium formulas hidden; show the applied values and pass/fail.

## Accessibility

- Gates use check/cross icons plus words, not colour alone.
- Distances, percentages and cents per bushel carry units everywhere.
- The checklist reads as a list with a summary sentence at the top.
- Keyboard path: Market -> Specialty -> contract -> gate -> evidence -> settle.
- Reduced motion disables the bin-sweep animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A player can see every gate, its requirement and their current value before signing.
- [ ] Each gate blocks the premium when unmet, with the reason shown.
- [ ] The premium cap is displayed and enforced in the settlement preview.
- [ ] A failed gate produces a discount or rejection on the receipt, never the full premium.
- [ ] Cleanout evidence requires real logged hours; an empty log is shown as missing, not met.
- [ ] The player can fix a red gate before delivery and watch it turn green.

## Core dependencies (out of scope)

- Premium rates, the cap, failed-lot discounts and tolerance values are catalog and engine calibration.
- Which specialty products exist and their units are catalog truth.
- Buyer contract terms and delivery windows are marketing-channel rules.

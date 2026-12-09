# The sprayer-hygiene farmer

## Verdict
Needs core work: H-36-1 and H-36-2 remain open, so stored pesticide and apiary coverage cannot be trusted; the frontend now lists `manage_sprayer` in More Tools and Manual renders the generated hygiene form (action plus machine id), but the Guided dialog opens empty, product/apiary/legal arguments are not exposed, and there is no sprayer or label surface. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Read registered sprayers, residue, storage expiry, field contamination, REI/PHI and work windows.
2. Register machines and inventory product; confirm product mode-of-action and shelf life.
3. Clean between incompatible loads (or make an explicit, costly override) before spraying.
4. Dispose of rinsate legally; notify pollinators before bloom sprays.
5. Apply only inside rate/stage/buffer/wind/REI/PHI/resistance label rules; read blocking reasons.
6. Track drift complaints, neighbour standing, inspections and fines; repeat cleanly next cycle.

## Required actions
- Orientation: `manage_sprayer action=status`, `get_field_status`, `get_spray_stop_status`, `get_notices`.
- Registration and loads: `manage_sprayer action=register|inventory`.
- Changeover: `manage_sprayer action=clean`, `spray_field` (with `uncleanOverride` only when explicit).
- Rinsate: `manage_sprayer action=rinsate`.
- Pollinators and storage: `manage_sprayer action=notify`.
- Application: `spray_field` with product, rate, zones, operator and ticket terms.
- Standing: drift complaints, Night inspection, fines.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `manage_sprayer action=status` | Listed in More tools; dialog has no controls | Partial: action text plus machine picker | Job only | No sprayer panel |
| `manage_sprayer action=register` | Listed in More tools; dialog has no controls | Partial: action text plus machine picker | Job only | No machine registration flow in Guided |
| `manage_sprayer action=inventory` | Listed in More tools; dialog has no controls | Partial: action only; product, quantity and shelf life are not in the generated schema | Job only | No pesticide inventory or expiry view |
| `manage_sprayer action=clean` | Listed in More tools; dialog has no controls | Partial: action text plus machine picker | Job only | No changeover warning before spray |
| `manage_sprayer action=rinsate` | Listed in More tools; dialog has no controls | Partial: action text plus machine picker; no legal/illegal toggle | Job only | No rinsate chore or legal/illegal comparison |
| `manage_sprayer action=notify` | Listed in More tools; dialog has no controls | Partial: action only; field and apiary ids are not in the generated schema | Job only | No pollinator notice action in Guided |
| `spray_field` | Covered | Yes | Job only | No label/REI/PHI/buffer summary in the dialog |
| `get_spray_stop_status` / `get_notices` | More tools (read) | Yes (inbox) | Job only | Stops and notices buried in inbox text |
| Drift complaints / standing | More tools (community tools) | Partial | Job only | No complaint or inspection history |
| Records / ids | Records dialog lists sprayer and other farm ids | Records dialog | n/a | Pesticide catalog ids may not be records |

## Critical gaps
1. **No sprayer-hygiene surface in Guided.** `manage_sprayer` is a specialist action (`src/_astro/src/game/action-catalog.ts:624-640`) but has no required argument group, so its dialog renders no action, machine or product controls (`:544-561`). Registration, clean, rinsate, notify, inventory and status are therefore all unreachable from Guided.
2. **No changeover guard in the spray dialog.** The player cannot see residue, incompatible mode of action, or the need to clean before submitting; the override is not surfaced as a deliberate, priced choice (`action-dialog.tsx:73-112`).
3. **No pesticide inventory or expiry.** Stored product quantity, shelf life and efficacy are not visible in any form: the generated `manage_sprayer` schema is narrowed to described arguments and omits `productId`, `quantityL` and `shelfLifeDays`, and there is no inventory table.
4. **No pollinator notice workflow.** Field/apiary identity and 30-day validity have no UI; `apiaryId` and `fieldId` are not in the generated `manage_sprayer` schema, so a notice cannot be composed from the form even when apiary records exist (`entity-options.ts:41-99`), and bloom-spray coverage is guesswork.
5. **Label gates are only rejection text.** Rate/stage/buffer/wind/REI/PHI/resistance checks are not summarized before the spray; the player learns by failing.
6. **No drift/standing history.** Complaints, inspections and fines are scattered across inbox text and community tools.
7. **The AI cockpit cannot run this persona.** It launches a generic run/season job with no persona prompt or live control (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Sprayer** card to Guided: machine list with last product, mode of action, residue, storage, condition; actions Register, Clean, Rinsate, Notify.
2. Pre-spray checklist in the spray dialog: product, rate, target stage, wind/buffer, REI/PHI, pollinator notice, resistance streak, with pass/fail chips and blocking reasons.
3. Make `uncleanOverride` an explicit checkbox with a contamination/efficacy warning.
4. Add a pesticide inventory table with quantity, expiry, storage efficacy and reorder.
5. Add a pollinator notice form (field + apiary) with validity and a bloom warning.
6. Show drift complaint and inspection history with standing trend.
7. Add an action selector to multi-action tools such as `manage_sprayer` in the Guided specialist dialog.

## Priority
P1 - High. Hygiene and legality are the persona's whole edge, and core's open High findings mean the UI cannot honestly claim a clean load even if it displayed one.

## Acceptance script
1. Start a fixed-seed 365-day farm with a sprayable field (seed input now exists).
2. Open More tools and search `manage_sprayer`; confirm the dialog has no action/machine/product controls (current) or the new Sprayer form after the fix.
3. In Manual, open `manage_sprayer action=register`; confirm the machine picker renders.
4. In Manual, open `manage_sprayer action=inventory`; confirm the product, quantity and shelf-life controls are absent from the generated schema.
5. Attempt to spray an incompatible product and confirm no changeover warning appears in the spray dialog.
6. Open `manage_sprayer action=rinsate` in Manual and confirm the legal/illegal toggle is absent.
7. Open `manage_sprayer action=notify` in Manual and confirm field/apiary controls are absent even when apiary records exist.
8. Spray with an out-of-label rate and confirm blocking reasons come back as result text.
9. Open Shop → Inputs and confirm pesticide product ordering is reachable.
10. In the AI cockpit, launch a generic run and confirm no sprayer-persona configuration or intervention exists.

## Core dependencies (out of scope)
- H-36-1: invented apiary notice coverage.
- H-36-2: free/unlinked stored pesticide.
- M-36-3: per-machine contamination is never written or consumed.
- L-36-5/L-36-7 schema aliases are reported fixed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are reachable in Guided (`GameScreen.tsx:606-629`, `:810-835`), and every available tool is listed through the specialist fallback (`action-catalog.ts:624-640`). The Shop's inputs tab can now prefill an `order_input` product (`shop-dialog.tsx:170-181`). Manual renders all schema fields with pickers from context entities and farm records (`entity-options.ts:41-99`, `schema-form.tsx:676-730`, `:889-927`), and entity fields with no records render as hinted text instead of disappearing (`schema-form.tsx:732-754`). Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The old "Shop unreachable" frontend gap is resolved. The verdict is unchanged at **Needs core work**.
- **What still blocks it:**
  - Frontend-fixable: no Sprayer card; `manage_sprayer` has no action selector in Guided; no changeover guard, label checklist, pesticide inventory table, pollinator workflow or standing history.
  - Core dependencies: H-36-1 invented apiary coverage; H-36-2 free/unlinked stored pesticide; M-36-3 per-machine contamination not written or consumed.

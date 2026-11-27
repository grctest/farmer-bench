# Step 2 — Name by role and unit

Renames must follow `lat.md/glossary.md` and `lat.md/core-primitives.md` vocabulary, and include units or scope where the value carries one. No public API export is renamed in this pass.

## Proposed renames (text only; not applied)

| File / line | Current | Proposed | Role / unit reason |
|---|---|---|---|
| `catalog/loader.ts:156` | `const info` | `const fileStat` | It is the `Stats` object whose `mtimeMs` and `size` feed the catalog fingerprint; "stat" states the type and role. |
| `runner/dispatcher.ts:622` (`envelope`) | `data: TData` | `resultData: TData` | Distinguishes the tool result body from the envelope, status and code fields assembled alongside it. |
| `runner/dispatcher.ts:779` (`stripUndefinedValues`) | `value: unknown` | `input: unknown` | It is the root of a recursively traversed tree, not a scalar value; the recursive calls pass each child. |
| `engine/observe.ts:103,144-154` | `value`, `item` | propose per-branch `rawValue` / `observationEntry` only after reading each fold | The current names are generic; a rename here must not imply a different schema field. Deferred to an observation-owner pass. |
| `engine/scoring.ts:483` | `result` | `foldedNav` (if the body confirms an accumulating NAV) | Include the unit (`cents` in the type, not the name) and the fold role. |

## Names that already carry units

`navCents` (`facade.ts#navSnapshot`), `cashCents` throughout ledger/scoring, `moisturePct` in crop quality, `startHour`/`endHour` in `clock.ts#PHASE_WINDOWS`, `maxRounds` (rounds, not hours), `mtimeMs`/`size` in `catalogFingerprint` — all follow the glossary and primitive docs. Do not rename them.

## Guardrail from `lat.md/core-primitives.md`

Money is integer cents behind the `Money` brand (`:17-23`); units are canonical (`CANONICAL_UNITS`, `:27-31`). A rename must not suggest a new unit or convert a branded value to a plain number. The proposals above are name-only and keep all types unchanged.

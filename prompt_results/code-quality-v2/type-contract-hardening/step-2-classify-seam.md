# Step 2 — Classify the seam

Decide whether each value is an open bag (bracket access + `typeof`/`??`) or a closed key set (named interface fields).

## Source-verified closed key sets

- `src/farmbench/engine/tick.ts:49-53` — `TickSystemContext` is `Readonly<Record<string, unknown>>` extended with **named** `completedClock: SimClock` and optional `seed?: string`. `src/farmbench/engine/tick.ts:91-94` constructs it by spreading the caller context and stamping `completedClock` — the sanctioned "closed fields over casts" pattern.
- `src/farmbench/engine/finance/night-context.ts:18-30` — `FinanceNightContext` has named `clock`, `seed`, `inspectionProbability`, optional `ecosystemPrograms`/`certificationDefinitions` and two mutable night-scratch fields. `resolveInspectionProbability` (`:33-40`) clamps via `Number.isFinite` and `Math.min/Math.max` with `DEFAULT_INSPECTION_PROBABILITY = 0.1` (`:15`) — no cast.
- `src/farmbench/engine/state/types.ts#FarmState` is the compatibility hub (`lat.md/state-model.md:11-13`), but the files owned by seams are the authority.

## Source-verified open bags

`src/farmbench/runner/tool-validation.ts:39-71` treats `args: unknown` as an open bag: `asRecord(args)['dry_run']` with bracket access and an explicit `=== true` guard (`:43`), and `validateToolArgs` returns a structured `ToolArgValidation` rather than a boolean or a cast result. `grep -c "input\['"` over `src/farmbench/tools/registry` → **440** bracket accesses, consistent with the documented `noPropertyAccessFromIndexSignature` discipline (`lat.md/design-decisions.md:83-89`).

## Observation

The one non-null assertion found (`quotes.ts:569`) sits on a **closed** value: `lotFor` has a typed return (`{...} | undefined`), so narrowing with a local variable is sufficient — no new interface field is warranted. Classification therefore yields no proposal to widen a public type.

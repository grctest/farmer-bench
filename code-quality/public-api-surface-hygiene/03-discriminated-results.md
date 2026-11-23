# Step 3 — Preserve discriminated results

This step verifies that public tool responses remain discriminated unions narrowing on `ok`, that failures carry typed failure data, and that the predicates and types are reachable from a public barrel. Source: `src/farmbench/runner/dispatcher.ts`, re-exported by `src/farmbench/public/ops-runner.ts`.

## 3.1 The envelope is a genuine discriminated union

`dispatcher.ts:295-316` defines `ToolEnvelopeBase` (status, code, stateHash, navCents, round counters, phase-closing diagnostics). `dispatcher.ts:319-328` defines `ToolFailureData`:

```ts
export interface ToolFailureData {
  readonly reason?: string;
  readonly message?: string;
  readonly tool?: string;
  readonly issues?: readonly { readonly path: string; readonly message: string }[];
  readonly harness?: boolean;
}
```

`dispatcher.ts:330-343` defines the union with `ok` as a literal discriminant:

```ts
export type ToolEnvelope<TData = unknown> = ToolEnvelopeBase & (
  | { readonly ok: true;  readonly data: TData }
  | { readonly ok: false; readonly data: TData & ToolFailureData }
);
```

The doc comment at `:330-338` explicitly states that narrowing on `ok` refines `data` from opaque `unknown` to a typed failure payload without a cast, and that the default `TData` keeps existing consumers source-compatible. The failed branch intersects the caller's `TData` with `ToolFailureData`, so typed failure data is preserved for callers that opt into a success payload.

## 3.2 Narrowing predicates

`dispatcher.ts:345-357` exports two type guards used by `.filter`/`.every` call sites:

- `isSuccessfulEnvelope<TData>(e): e is ToolEnvelope<TData> & { ok: true }` — narrows to `ok: true` (`:346-350`).
- `isFailedEnvelope<TData>(e): e is ToolEnvelope<TData> & { ok: false }` — narrows to `ok: false` (`:353-357`).

`lat.md/public-api.md:13-17` documents exactly this contract and names all four symbols plus their published path (`ops-runner.ts`).

## 3.3 Construction keeps the discriminant literal

`dispatcher.ts:581-619` centralizes envelope construction in `envelope<TData>(session, ok, code, data): ToolEnvelope<TData>`. The comment at `:583-585` explains that `ok` is boolean at construction but always one literal at runtime, so the result is a member of the union; the single `as ToolEnvelope<TData>` assertion is confined to this factory. `rejectedToolEnvelope` (`:629-640`) builds failed envelopes through the same factory with `ok = false`, carrying the call-site `data` (typed as `ToolFailureData` intersect in the union type). Rejections across the dispatcher (`:834-1193`, `:1324-1342`, `:1482-1517`) all funnel through it; no ad-hoc literal envelope construction was found.

## 3.4 Public reachability and manifest coverage

`public/ops-runner.ts:51-63` publishes the envelope types and predicates:

- `export type { ToolEnvelope, ToolFailureData, ToolSession }` (`:51-55`)
- `export { createSession, invokeBatch, invokeTool, isFailedEnvelope, isSuccessfulEnvelope, sessionState }` (`:56-63`)

`index.ts:11` re-exports `public/runner.ts`, which forwards to `ops-runner.ts` (`public/runner.ts:2`), so the envelope API is reachable from the package root. The manifest contains the runtime members `isFailedEnvelope` (`api-manifest.json:576`), `isSuccessfulEnvelope` (`:587`), `invokeTool` (`:573`), `invokeBatch` (`:572`), `createSession` (`:410`), and `sessionState` (`:876`); by design it does not list the two types (see step 1 §1.6). The `ToolEnvelope` union, predicates, and failure data are intact and correctly curated. **No surface fix is proposed for this step** (recorded as verified-working in [findings-and-fixes.md](findings-and-fixes.md), F-08).

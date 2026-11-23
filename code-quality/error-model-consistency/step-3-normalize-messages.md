# Step 3 — Normalize every caught `unknown` through `errorMessage`

The design intent is explicit: `errorMessage` (`core/errors.ts:171-173`) is
"the single audited `unknown`-to-`string` conversion used by harness fault
records, tool-error classification, and tool handler rejections" (`:165-170`),
and `lat.md/design-decisions.md#Compile-time strictness` says it "replaces
caught-value casts so a thrown non-`Error` is normalized instead of yielding
`undefined`". This step checks how fully that contract is honored.

## 3.1 The canonical extractor (correct)

```ts
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
```

Consumers that already use it correctly:

- `harnessFaultFrom` (`core/errors.ts:177`) — feeds the harness fault message.
- `classifyToolError` (`tools/tool-codes.ts:577`) — feeds the classified message.
- Engine/tool helpers: `engine/marketing-contracts.ts:495`,
  `engine/scheduler/index.ts:1308`, and ~40 handler catch sites such as
  `tools/registry/finance.ts:160,187,223,267`,
  `tools/registry/insurance.ts:192,415,632,750`,
  `tools/registry/advanced-systems.ts:652,954,1094,1354`,
  `tools/registry/observe.ts:1300`, `tools/registry/markets.ts:196`.

## 3.2 Five cast sites that bypass it

| Site | Current construct | Failure mode if a non-`Error` is thrown |
|---|---|---|
| `tools/registry/disaster-aid.ts:93` | `data: { message: (error as Error).message }` | `message: undefined` leaks into the envelope |
| `tools/registry/operations.ts:603` | same, in `PRECONDITION_FAILED` catch | `message: undefined` |
| `tools/registry/infrastructure.ts:110` | same, in `register_infrastructure_asset` catch | `message: undefined` |
| `tools/registry/infrastructure.ts:150` | same, in `inspect_infrastructure_asset` catch | `message: undefined` |
| `tools/registry/infrastructure.ts:196` | same, in `repair_infrastructure_asset` catch | `message: undefined` |

In practice these helpers currently throw `Error` subclasses, so the bug is
latent rather than observed; it is nonetheless exactly the failure mode
`errorMessage` exists to prevent, and a checked-in unit test would catch a
future regression.

## 3.3 A duplicate extractor

`tools/registry/scheduler.ts:1085-1088` defines:

```ts
function errorMessageFrom(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
```

used only at `:967`. It is a byte-for-byte reimplementation of `errorMessage`
and violates the "single audited extractor" rule without adding behavior.

## 3.4 Inline duplications at other audited seams

- `providers/types.ts:133-135` in `classifyProviderError`:
  `error instanceof Error ? error.message : String(error)` — the provider
  failure path named in spec section 4 should share the same extractor.
- `engine/crop-zone-commit.ts:211,303,365,397`: four catch blocks inline the
  same ternary while rethrowing bare `Error` (`:210,302,364,396`).
- ~30 further inline copies across `providers/session.ts`, `cli/commands/*`,
  `validity/*`, and `season/*` (full inventory in step 1.3). They are
  behaviorally correct for `Error`/non-`Error` inputs but not centralized.

## 3.5 Harness fault bounding — partially honored

`harnessFaultFrom` (`core/errors.ts:176-187`) normalizes the message via
`errorMessage` (`:177`) but bounds only the stack (`:178-181`, 1,024 chars).
The interface comment at `:155` and `lat.md/error-model.md:43` promise a
"bounded message/stack". A thrown very large string therefore produces an
unbounded `HarnessFault.message` that is copied into attempt manifests
(`season/attempt.ts:577-579`). The list itself is correctly bounded by
`appendHarnessFault` / `MAX_HARNESS_FAULTS = 32` (`:163,190-196`).

## 3.6 Proposed normalization (summary; detail in findings-and-fixes.md)

1. Replace the five `(error as Error).message` casts with `errorMessage(error)`
   and import it from `../../core/errors.ts`.
2. Delete `errorMessageFrom` in `scheduler.ts` and import `errorMessage`.
3. Route `classifyProviderError` and the four `crop-zone-commit.ts` catch blocks
   through `errorMessage`.
4. Introduce a named message-length cap in `harnessFaultFrom` so both fields of
   `HarnessFault` are genuinely bounded.
5. Add a unit test that a handler throwing a non-`Error` still produces a
   string `message` in the rejection envelope and in the harness fault record.

No code was changed; these are proposals only.

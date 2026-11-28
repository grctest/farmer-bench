# Step 3 — Preserve discriminated results

Evidence: **[SRC]** + **[RT]** (regression suite).

- `src/farmbench/runner/dispatcher.ts#ToolEnvelope` discriminates on `ok`; `#ToolFailureData` carries the typed failure fields; `#isSuccessfulEnvelope` / `#isFailedEnvelope` narrow for `filter`/`every`. [SRC]
- The envelope is published through `src/farmbench/public/ops-runner.ts` and reachable from the root without casts. [SRC]
- `bun test tests/unit/tool-schema-parity.test.ts`: **4 pass / 0 fail, 987 expect calls** — argument-schema parity, including closed provider schemas, holds. [RT]

No change proposed. The earlier concern about an open dispatch schema is resolved (`registry.ts:614,622` pass `closed = true`).

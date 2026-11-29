# Stage 4 — Rinsate

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `manage_sprayer action=rinsate`, M/A/E | one entry | source-verified |
| Reachable | `legal` absent from schema vocabulary | **detection path blocked** | source-verified |
| Executed | `engine/sprayer-hygiene.ts#disposeRinsate:466` | legal default path live | source-verified |
| Effective | legal paid disposal vs seeded fine | only legal reachable | source-verified |
| Observable | `NOT_FOUND`/`INSUFFICIENT_FUNDS` recovery | source-verified |
| Settled | cost/fine ledger once | source-verified |
| Repeatable | bounded unique record ids | source-verified |

## Complete trace

`disposeRinsate` defaults to `legal` and posts the legal disposal cost. The handler's `input['legal'] !== false` (`registry/sprayer-hygiene.ts:86`) cannot be flipped through the public tool because `legal` is absent from `input-schema-fallbacks.ts`/`registry.ts` and the generated closed validation schema rejects it. Finding: **L-36-9 (Low, NEW)**.

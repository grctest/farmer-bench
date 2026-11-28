# Step 3 — Validator parity

Evidence: **[SRC]** + **[RT]**.

- Ajv strict options: exactly one `new Ajv({{ allErrors: true, strict: true }})` in `catalog/validate.ts:18`. No divergent strict-mode configuration found. [SRC]
- Closed schemas: `fallbackInputSchema` sets `additionalProperties: false` (`:263`); `validationSchemaFor(..., true)` now does the same at dispatch (`:614,622`); per-tool hand-written schemas and `schema-extras.ts:44` also close their properties. [SRC]
- `bun test tests/unit/tool-schema-parity.test.ts`: **4 pass / 0 fail, 987 expects** — provider/dispatch parity holds. [RT]
- Bracket-access handling: `tool-validation.ts#validateToolArgs` normalizes legacy snake_case aliases before validation; unchanged. [SRC]

Finding 1 from the prior audit is fully closed. The remaining validator work is the persisted-state structural check (finding 2) and the two separate compile caches (finding 3).

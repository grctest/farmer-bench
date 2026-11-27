# Alias normalization

Aliases normalize before handlers; validation still runs on the raw argument object, which is a latent regression risk.

- **S** `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`:199–220`) publishes 20 snake/camel pairs; `#normalizeToolArgKeys` (`:227`) retains originals and lets explicit camelCase win. `src/farmbench/runner/dispatcher.ts#invokeToolCore` validates raw `args` at `:1061` and passes `normalizeToolArgKeys(args)` to handlers at `:1135`.
- **R** all alias spellings are declared in `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS`, so both spellings satisfy validation in this tree; copied keys did not produce validation failures in the companion contractor probe (`field_id`/`fieldId`, `booking_id`/`bookingId`).
- **S / finding** FS-2 (Medium): if a future alias pair is added to `TOOL_ARG_ALIASES` without adding both spellings to the key sets, a closed schema would reject a legitimate snake_case key *before* normalization. **Fix:** compute `const normalizedArgs = normalizeToolArgKeys(args ?? {})` once, validate that value, and pass it to the handler while keeping the idempotency key on the original args; add a module-load assertion that every alias side is in the key sets.
- **S** advertised non-ID aliases can still be ignored by handlers (e.g. `binId` on `store_grain`, which reads `structureId`): finding FS-3 (Low)/prior F6 — add `binId → structureId` to the alias table or read it in the handler.

Verdict: current alias behaviour is correct; ordering and advertised-but-unused aliases are latent defects.

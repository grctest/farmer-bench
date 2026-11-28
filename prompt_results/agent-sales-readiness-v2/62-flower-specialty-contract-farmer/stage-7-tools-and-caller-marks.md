# Stage 7 — Tools and caller marks

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/tool-catalog.md#Crop and animal expansion`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with forged `variety`/`grade`/`price`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Caller keys are echoed as ignored at `markets-specialty.ts:1332-1379`; committed proxy delta 11,948c seed 3 (**committed-artifact**) is not a forged arm.
- Source symbols inspected: `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`:396`, registered `tools/registry.ts:163`), `#deriveIdentityRecord` (`:286`); `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:118`); `tools/input-schema-fallbacks.ts:258`.

The specialty tools are exposed and routed, and identity is rebuilt from state rather than caller input.

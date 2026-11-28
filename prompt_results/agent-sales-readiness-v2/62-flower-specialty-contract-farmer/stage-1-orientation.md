# Stage 1 — Orientation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels#Specialty contracts`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy delta 11,948c cash on seed 3 is **committed-artifact** and does not expose contract reads directly.
- Source symbols inspected: `engine/observe.ts#buildObservation` (`:2377`); `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`:396`, registered at `tools/registry.ts:163`); `engine/specialty-contracts.ts#specialtyProgrammeTerms` (`:970-980`), `#specialtyProgrammeDeliverySlots` (`:1007`), `#specialtyIdentityFailures` (`:1187`); `tools/input-schema-fallbacks.ts:258`.

Programme terms, document requirements, variety gates and delivery slots are observable through the specialty tool entries before any delivery is attempted.

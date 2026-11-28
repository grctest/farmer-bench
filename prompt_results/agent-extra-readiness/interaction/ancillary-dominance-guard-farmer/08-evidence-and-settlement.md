# Stage 8 — Evidence and settlement

Final verdict on cap-and-settle behavior.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`, `lat.md/finance-night.md`, `lat.md/error-model.md`.

## Evidence assembled

- **[source-verified]** live chains: `ancillaryDominanceGuard`/`phaseAncillaryCapCents`/`cappedAncillaryIncomeCents` → `finance.ts:2137-2159` → `postLedgerEntry` settlement at `:2300-2345`; `customHire` observation → `buildObservation` → provider prompts.
- **[runtime-probed]** seed-1 helper probes confirmed the four phase caps, clipping of 20,000¢ to 6,000¢, and `dominanceGuard(6000,'morning') === true`.
- No full dispatcher transcript (`bun` unavailable); no strike-count probe was run, so the no-lockout conclusion is source-verified from the `OK` code path.

## Verdict

**The guard, caps and capped settlement are live and correct.** Three residual findings: misleading/missing observation fields (F1), zero-cash `OK` envelope on exhaustion (F2), and an unreachable published night cap with no dynamic dominance measure (F3).

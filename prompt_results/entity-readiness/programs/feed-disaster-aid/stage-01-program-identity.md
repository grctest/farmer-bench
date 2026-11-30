# Stage 1 — Program identity (`feed_disaster`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One definition `DISASTER_PROGRAMS.feed_disaster` (`tools/registry/programs.ts:68-80`) plus two tools on the same entity: `apply_grant` (`:248`) and `claim_disaster_aid` (`tools/registry/disaster-aid.ts:82-89`); unique registry names asserted at `registry.ts:636-640`. |
| Reachable | PASS | `apply_grant` phase `M/A/E`; `claim_disaster_aid` phase `M/A/E`; both non-placeholder. |
| Executed | PASS | `apply_grant` evaluates the definition (`programs.ts:320-342`); `claim_disaster_aid` evaluates with `evaluateDisasterAid` (`disaster-aid.ts:141-156`). |
| Effective | PASS | Rate 12,000¢/acre from `DISASTER_AID_RATES_CENTS.feed` (`engine/disaster-aid.ts:22-27`), pool 3,000,000¢ from `DISASTER_AID_POOLS_CENTS.feed` (`:30-35`), documents `feed_inventory` + `loss_evidence` (`programs.ts:73`), 45-day lag (`disaster-aid.ts:47-48`). A caller-supplied rate is not read. |
| Observable | PASS | `get_disaster_aid_status` publishes kind, documents, cap and deadline (`quotes.ts:842-893`) — but see FD-03. |
| Settled | PASS | Scheduled `grant_payment` → `grantReceiptsNight`. |
| Repeatable | NOT PROBED | — |

**Doc check (committed-artifact).** `lat.md/information-programs.md:29` describes event-linked feed/grazing aid with current-event checks, 30-day notice, document validation, pools and a 45-day lag; this matches `claim_disaster_aid` but not the `apply_grant` path (FD-01). Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **program identity**, the current source is fully functional at the source-wiring level: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/events.ts#activeHazardCount`, `engine/credit.ts#emergencyMicroDistressReason`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The entity-level caveat (FD-01 (`apply_grant` is a second, ungated feed-aid authority) FD-02/FD-03 (Self-attested loss and misreported status readout)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.

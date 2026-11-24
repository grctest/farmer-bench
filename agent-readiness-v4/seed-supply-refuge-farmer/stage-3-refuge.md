# Stage 3 — Refuge (v4, seed 1)

**Works.** `seedOrderRefugeCheck` in `src/farmbench/engine/input-market.ts:304` calls `refugeComplianceMet` and a shortfall still produces a `SEED_REFUGE_SHORTFALL` notice. The 20% requirement constant is present (`src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT:244`).

**Broken.** Both v3 refuge findings remain open:
- F-04: `refugeComplianceMet` (`specialty-contracts.ts:247-262`) throws `RangeError('total acres must be finite and positive')` for `totalAc <= 0` (`:255-256`). The inputs handler (`src/farmbench/tools/registry/inputs.ts:162-165`, `:233-237`) passes `refugeAcresRaw`/`refugeTotalRaw` through without bounding them, so a zero-acre attestation surfaces as `HARNESS_ERROR` instead of a correctable `VALIDATION_ERROR`.
- F-05: `specialtyIdentityGates` (`specialty-contracts.ts:621-670`) still treats refuge as satisfied whenever `record.refugeTotalAcres === undefined` (`:658-659`). No `SPECIALTY_PROGRAMME_TERMS.documents` row requires a refuge document, so a lot with no attestation settles as refuge-compliant. `get_specialty_terms` does not publish `requiredRefugePct: 0.2`.

**Agent impact.** Attesting correctly is possible but not enforced at audit; a malformed attestation produces an unrecoverable-looking harness fault. Source-verified, runtime not re-probed; no post-v3 fix landed.

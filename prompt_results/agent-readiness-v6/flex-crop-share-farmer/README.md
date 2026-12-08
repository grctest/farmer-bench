# Flex and crop-share lease farmer audit

Persona: a lease-terms tactician playing a full 365-day season through the public tool surface, whose edge is the contract (fixed, flex, 50/50 crop-share, pasture by acre/AUM) rather than acres or ownership.

## Overall verdict

**Partially functional.** (Verdict history: original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- **Technical support:** the lease tool surface is registered and source-traceable end to end (`create_lease`, `settle_negotiated_lease`, `lease_pasture`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `get_lease_status`, `request_rent_renegotiation`, `bid_on_land_auction`), and the Night rent/share settlement paths exist. One Medium defect (notice term keying) and two Low defects (misleading `ignoredArgs`, missing current-map docs) remain.
- **Economic viability:** **not established.** This was a source-only audit. No fixed-seed 365-day dispatcher run was authorized, so persona profitability is not claimed.

Fixed evidence setup for every claim: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed.**

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Terms and acquisition | [stage-2-terms-acquisition.md](stage-2-terms-acquisition.md) | Functional (source-verified) |
| 3 Rent and renegotiation | [stage-3-rent-renegotiation.md](stage-3-rent-renegotiation.md) | Functional with caveats |
| 4 Notices and renewal | [stage-4-notices-renewal.md](stage-4-notices-renewal.md) | Partially functional (F-80-1) |
| 5 Crop-share and flex settlement | [stage-5-crop-share-flex.md](stage-5-crop-share-flex.md) | Functional (source-verified) |
| 6 Pasture terms | [stage-6-pasture-terms.md](stage-6-pasture-terms.md) | Functional with caveat (F-80-2) |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical, 0 High, 1 Medium, 2 Low.

Verification and limits: [verification.md](verification.md).

## Enhancement pass

Re-verified source-first on the enhancement pass: 3 findings touched - 2 confirmed, 1 corrected (F-80-1 impact), 0 invalidated, 0 new. F-80-1's stale-notice effect is worse than originally stated: it blocks renewal rather than merely misleading status. No runtime probe was authorized; all claims remain source-verified.

## Evidence labels

- **source-verified** — read directly in `src/farmbench` at the cited symbol/line.
- **committed-artifact** — a checked-in artifact; dated evidence only.
- **runtime-probed** — none in this audit.
- **historical** — prior-audit notes carried as leads only.

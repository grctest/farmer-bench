# Stage 5 — Rosters (v4)

**Works.** Standing duties materialise in the Night labour pass, roll seeded attendance and stamp the herd care ledger for present workers (`engine/workforce.ts:278-315`; `engine/labor-system.ts:550` now also rolls reliability).

**Still broken.** CD-3 (partial): a `no_show` lowers reliability via the new roll but has no direct pay/morale/incident consequence. CD-5: the closed `CareTask` vocabulary (`engine/care.ts:15-27`) is not enumerated by the `manage_workforce` description (`tools/registry/workforce.ts:38-39`). CD-7: assignee selection uses the global `completions.length` counter (`engine/workforce.ts:294`). **Fix:** per-duty rotation counters and explicit task enumeration. Source-verified, runtime not re-probed.

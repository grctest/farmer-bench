# Stage 2 — Harvest moisture

Design intent: `drydownMoisture` (`harvest.ts:148-169`) should carry field conditions into the lot and be observable.

Current source: `drydownMoisture` is consumed only by `moistureSettlementPreview` (`harvest.ts:692-708`, call at `:707`), which surfaces `projectedMoisturePct` in observation (`observe-views.ts:645,671`) and a logistics preview (`logistics.ts:1759-1763`). No settlement function calls it; payable dockage is derived from buyer terms (`elevator.ts:495,604`) and scale ticket (`elevator.ts:185,227`).

Verdict: **observable but advisory.** The projection is real and read from the same persisted moisture, but it changes no cash. Residual F14-02b: rename the observation field `projectedMoisturePctPreview` or pair it with the settlement-based dockage so an agent does not read it as payable. [source-verified]

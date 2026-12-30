/**
 * Fixed-seed (seed 1) 365-day dispatcher season for the traceability lens.
 *
 * Two identical seed-1 seasons run in parallel: the control lands no chain
 * audits, the audit arm records every lifecycle duty via the public
 * `record_chain_audit` tool, plants and harvests one corn field so a real
 * harvested lot exists, and sells it via `sell_spot`.
 *
 * Documented preconditions (not part of the lens):
 *   - the clock is placed on day 110 (inside corn's planting window);
 *   - one seed-corn inventory lot is injected at day 110;
 *   - the remaining 255 days run through real phase ticks.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-season.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { LIFECYCLE_CHAINS } from '../../../../src/farmbench/engine/lifecycle-chains.ts';
import { traceabilityComplete } from '../../../../src/farmbench/engine/food-safety.ts';
import {
  cleanAuditCreditCents,
  verificationFieldsFor,
} from '../../../../src/farmbench/engine/verification.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `season-${seq}`);
}
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};
const stateOf = (session: Session) => session.run.state as any;

async function runSeason(recordAudits: boolean) {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((110 - 1) * 4),
    },
  } as typeof session.run;

  let planted = false;
  let harvested = false;
  let sold = false;
  const events: string[] = [];

  for (let day = 110; day <= 365; day += 1) {
    while (session.reflectionPhase) {
      await call(session, 'end_day', {});
    }
    while (stateOf(session).clock.day !== day) {
      if (stateOf(session).clock.day > day) break;
      tick(session);
    }

    if (day === 110) {
      if (recordAudits) {
        for (const chain of LIFECYCLE_CHAINS) {
          for (const duty of chain.duties) {
            await call(session, 'record_chain_audit', {
              chainId: chain.id,
              dutyId: duty.id,
              status: 'complete',
              evidenceTool: duty.toolNames[0],
            });
          }
        }
        events.push('audits-recorded');
      }
      // Inject one seed cart and plant F-001.
      session.run = {
        ...session.run,
        state: {
          ...stateOf(session),
          inventory: [
            ...stateOf(session).inventory,
            {
              id: 'L-SEASON-SEED-CORN',
              productId: 'seed-corn',
              quantity: 1340000,
              unit: 'seeds',
              valueCents: 5360000,
              seedLot: {
                lotKey: 'SEASON-SEED-1',
                purity: 0.99,
                traitLicensed: true,
                certified: true,
              },
            },
          ],
        },
      } as typeof session.run;
      await call(session, 'configure_machine', {
        machineId: 'row_crop_tractor_150',
        attachmentId: 'planter_8row',
      });
      const p = await call(session, 'plant_field', {
        field_id: 'F-001',
        crop: 'corn',
        seed_units: 1340000,
        seedLotId: 'L-SEASON-SEED-CORN',
        frostOverride: true,
        machine_id: 'row_crop_tractor_150',
        operator: 'W-owner',
      });
      planted = p.code === 'OK' || p.code === 'QUEUED';
      events.push(`plant:${p.code}`);
    }

    if (planted && !harvested && day >= 150) {
      const field = stateOf(session).fields.find((f: any) => f.id === 'F-001');
      const mature = field?.cropStand?.stage === 'mature';
      if (mature) {
        await call(session, 'configure_machine', {
          machineId: 'combine_class7',
          attachmentId: 'corn_header_8row',
        });
        const h = await call(session, 'harvest_field', {
          field_id: 'F-001',
          machine_id: 'combine_class7',
          operator: 'W-owner',
          frostOverride: true,
        });
        harvested = h.code === 'OK' || h.code === 'QUEUED';
        events.push(`harvest:${h.code}@${day}`);
      }
    }

    if (harvested && !sold) {
      const cornLots = stateOf(session).inventory.filter(
        (l: any) => l.productId === 'corn' && l.harvestReport !== undefined,
      );
      if (cornLots.length > 0) {
        const lot = cornLots[0];
        for (let attempt = 0; attempt < 6; attempt += 1) {
          if (stateOf(session).clock.phase !== 'evening') tick(session);
          const s = await call(session, 'sell_spot', {
            crop: 'corn',
            lotId: lot.id,
            quantity: Math.floor(lot.quantity),
          });
          if (s.code === 'OK') {
            sold = true;
            events.push(`sold:${s.code}@${day}`);
            break;
          }
          events.push(`sell-try:${s.code}`);
          break;
        }
      }
    }
  }

  const state = stateOf(session);
  const cornLots = state.inventory.filter(
    (l: any) => l.productId === 'corn' && l.harvestReport !== undefined,
  );
  return {
    recordAudits,
    events,
    finalDay: state.clock.day,
    finalYearIndex: state.clock.yearIndex,
    cashCents: state.finance.cashCents,
    navCents: computeNav(state).navCents ?? null,
    chainRecords: (state.chainAudit?.records ?? []).length,
    chainSummary: (await call(session, 'get_chain_audit', {})).data?.summary,
    cornLots: cornLots.map((lot: any) => ({
      id: lot.id,
      quantity: lot.quantity,
      traceable: traceabilityComplete(lot),
      hasHarvestReport: lot.harvestReport !== undefined,
    })),
    verification: verificationFieldsFor(state),
    cleanAuditCreditCents: cleanAuditCreditCents(state),
  };
}

const audited = await runSeason(true);
console.log('AUDITED', JSON.stringify(audited));

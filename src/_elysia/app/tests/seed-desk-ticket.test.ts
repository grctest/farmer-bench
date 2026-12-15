import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#seed-desk-ticket]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-test',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('seed desk ticket', () => {
  test('projects a signed seed programme contract as a seed ticket', async () => {
    const run = await createRun({ seed: 'seed-ticket-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-SEED-1',
          productId: 'seed-corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 250_000,
          seedLotId: 'LOT-SEED-1',
          seedLot: {
            lotKey: 'SEED-KEY-1',
            purity: 0.98,
            certified: true,
            traitLicensed: true,
          },
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-0-5-ip_corn-1',
              programmeId: 'ip_corn',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 5,
              deliverySlot: 'AM',
              priceBasis: null,
              deliveryDay: 240,
              deliveryYearIndex: 0,
              documents: ['approved_seed_sku'],
              settledLotIds: [],
              committedQuantity: 80,
            },
          ],
        },
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const ticket = context.desks?.seed?.tickets[0];
    expect(ticket).toMatchObject({
      contractId: 'SPEC-0-5-ip_corn-1',
      programmeId: 'ip_corn',
      status: 'signed',
      committedQuantity: 80,
      unit: 'bu',
      premiumCentsPerBu: 50,
      deliveryDay: 240,
      deliveryYearIndex: 0,
      deliverySlot: 'AM',
      settledLots: 0,
      enablingTool: 'settle_specialty_contract',
    });
    expect(ticket?.shortfallPenaltyCentsPerUnit).toBeUndefined();
  });
});

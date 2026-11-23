/** Fixed-seed --seed 1 probe: which scouting store does each info tool write? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;
const fieldId = state.fields[0]?.id ?? '';

const before = {
  fieldScoutingHistory: (state.fields[0]?.scoutingHistory ?? []).length,
  infoScoutingHistory: (state.extendedSystems?.info?.scoutingHistory ?? []).length,
  cashCents: state.finance.cashCents,
};

const visit = await invokeTool(session, 'scout_field_visit', {
  fieldId,
  focus: 'pest',
});
const afterState = session.run.state;
const net = await invokeTool(session, 'get_info_network', {});
const netData = (net.ok ? net.data : {}) as Record<string, unknown>;

const after = {
  fieldScoutingHistory: (afterState.fields[0]?.scoutingHistory ?? []).length,
  infoScoutingHistory: (
    afterState.extendedSystems?.info?.scoutingHistory ?? []
  ).length,
  cashCents: afterState.finance.cashCents,
  infoNetworkScoutingEntries: (netData['scouting'] as unknown[]).length,
};

console.log(
  JSON.stringify(
    {
      seed: '1',
      fieldId,
      visitOk: visit.ok,
      before,
      after,
      fieldStoreUnchangedByVisit:
        before.fieldScoutingHistory === after.fieldScoutingHistory,
      infoStoreGrewByVisit:
        after.infoScoutingHistory === before.infoScoutingHistory + 1,
      note:
        'sprayThresholdBlock reads field.scoutingHistory (written by scout_field), not the info scouting store written by scout_field_visit',
    },
    null,
    2,
  ),
);

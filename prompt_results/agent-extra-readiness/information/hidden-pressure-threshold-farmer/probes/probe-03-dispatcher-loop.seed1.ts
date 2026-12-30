/**
 * Probe 3 — the public treatment loop with seed 1: scout, status, install a
 * control (ledger + cash + damage-factor change), duplicate guard, and the
 * economic-threshold refusal.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-03-dispatcher-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const stand = createCropStand({
  cropId: 'corn',
  baseTempC: 10,
  upperTempC: 30,
  gddTarget: 1000,
  plantingDay: 1,
  plantingYear: 0,
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 200,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual',
    referencePriceCentsPerUnit: 500,
    harvestCostCentsPerUnit: 100,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
});
const planted = {
  ...base,
  clock: { yearIndex: 0, day: 110, phase: 'morning' as const, ticks: 436 },
  fields: base.fields.map((f: any) =>
    f.id === 'F-001' ? { ...f, cropStand: stand } : f,
  ),
};
const session = createSession({ ...run, state: planted });
const st = () => (session as any).run.state;
const stateOf = () => st();
const cashBefore = stateOf().finance.cashCents;
const ledgerBefore = stateOf().ledger.postings.length;

const scout = await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
const cashAfterScout = stateOf().finance.cashCents;
const ledgerAfterScout = stateOf().ledger.postings.length;

const statusFresh = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
const factorBefore = (statusFresh.data as any)?.fieldDamageFactor;

const installNetting = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'bird_netting',
});
const cashAfterInstall = stateOf().finance.cashCents;
const ledgerAfterInstall = stateOf().ledger.postings.length;
const controlCount = stateOf().fields[0].wildlife?.controls?.length ?? 0;
const lastLedger = stateOf().ledger.postings.at(-1);
const duplicate = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'bird_netting',
});
const belowThreshold = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'deer_fence',
});
const advisoryBelow = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'deer_fence',
  advisoryOnly: true,
});
const statusAfter = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });

const obsAfter = await invokeTool(session, 'get_observation', {});
const alertScan = (data: any): unknown[] => {
  const found: unknown[] = [];
  const visit = (node: any, path: string) => {
    if (node === null || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, path);
      return;
    }
    if (typeof node.id === 'string' && node.id.startsWith('wildlife:')) {
      found.push({ path, id: node.id, message: node.message, severity: node.severity, enablingTool: node.enablingTool, basis: node.basis });
    }
    for (const [key, value] of Object.entries(node)) visit(value, `${path}.${key}`);
  };
  visit(obsAfter.data, 'observation');
  return found;
};

const out = {
  seed: '1',
  scout: {
    code: scout.code,
    costCents: (scout.data as any)?.costCents,
    cashDelta: cashAfterScout - cashBefore,
    ledgerDelta: ledgerAfterScout - ledgerBefore,
    values: (scout.data as any)?.values,
    damageModelActivated: (scout.data as any)?.damageModelActivated,
  },
  statusFresh: {
    code: statusFresh.code,
    observedPressure: (statusFresh.data as any)?.observedPressure,
    fieldDamageFactor: factorBefore,
    recommendations: (statusFresh.data as any)?.recommendations,
  },
  installNetting: {
    code: installNetting.code,
    costCents: (installNetting.data as any)?.costCents,
    cashDelta: cashAfterInstall - cashAfterScout,
    ledgerDelta: ledgerAfterInstall - ledgerAfterScout,
    controlCount,
    controlId: (installNetting.data as any)?.controlId,
    economicPayback: (installNetting.data as any)?.economicPayback,
    economicPaybackAdvisoryOnly: (installNetting.data as any)?.economicPaybackAdvisoryOnly,
    ledgerEntry: lastLedger
      ? {
          memo: lastLedger.memo,
          lines: lastLedger.entries.map((l: any) => ({ accountId: l.accountId, direction: l.direction, amountCents: l.amountCents })),
        }
      : null,
  },
  duplicateInstall: { code: duplicate.code, data: duplicate.data },
  belowThresholdInstall: { code: belowThreshold.code, data: belowThreshold.data },
  advisoryBelowThresholdInstall: {
    code: advisoryBelow.code,
    economicPayback: (advisoryBelow.data as any)?.economicPayback,
    economicPaybackAdvisoryOnly: (advisoryBelow.data as any)?.economicPaybackAdvisoryOnly,
  },
  statusAfter: {
    fieldDamageFactor: (statusAfter.data as any)?.fieldDamageFactor,
    damageFactorImproved: (statusAfter.data as any)?.fieldDamageFactor > factorBefore,
    controls: ((statusAfter.data as any)?.controls ?? []).map((c: any) => ({
      id: c.id,
      controlId: c.controlId,
      efficacy: c.efficacy,
      economicPayback: c.economicPayback,
    })),
    recommendationsStillPresent: (statusAfter.data as any)?.recommendations !== undefined,
  },
  alertsInObservation: alertScan(obsAfter.data),
};
console.log(JSON.stringify(out, null, 2));

import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Wet-traffic compaction farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field card's Soil block (moisture,
 * trafficability with reason, compaction with a plain word such as "firm" or
 * "heavy"), the Operation warning on any heavy pass, the Relief card in the
 * field plan, and the harvest summary line for compaction-attributed loss.
 *
 * Analysis (Partially supported): Partially supported. The engine already
 * writes a persisted compaction number with a bounded wet-pass uplift and a
 * 0.75 yield floor, and a compaction chip plus a deep-compaction alert reach
 * the dashboard, but no surface previews the debit, shows the yield factor, or
 * keeps a compaction history.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer):
 * stages 1-5 audited; findings 0 critical, 0 high, 8 medium, 4 low - compaction
 * is real persisted state read by harvest settlement, growth quality and the
 * grid infiltration kernel, but the wet threshold (WFPS 0.85) sits above the
 * trafficability ceiling (0.75) (C1), zoned tillage never writes it (C2) and an
 * unconditional nightly decay erodes it ~30% a year (C4).
 */
const prompt = loadPrompt('environmental-prompts/61-wet-traffic-compaction-farmer.md');

/** Read the field status rows through the API (read-only, phase *). */
async function fieldStatus(
  page: Page,
): Promise<readonly Record<string, unknown>[]> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_field_status', args: {} },
    ]);
    expect(result.ok, `get_field_status answers: ${result.code}`).toBe(true);
    const details = (result.results[0]?.details ?? {}) as Record<string, unknown>;
    return (details['fields'] ?? []) as readonly Record<string, unknown>[];
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The field card shows soil moisture, trafficability with the engine's reason, and the persisted compaction value before any operation.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // Engine authority (stage 1): field status publishes moisture,
    // trafficability, WFPS and (when set) the persisted compaction.
    const rows = await fieldStatus(page);
    expect(rows.length, 'the farm has fields').toBeGreaterThan(0);
    expect(typeof rows[0]?.['soilWaterMm'], 'soil water is published').toBe(
      'number',
    );
    expect(typeof rows[0]?.['trafficable'], 'trafficability is published').toBe(
      'boolean',
    );
    expect(
      typeof rows[0]?.['waterFilledPoreSpace'],
      'WFPS is published',
    ).toBe('number');
    test.fail(
      true,
      'gap: the Soil block stops at soil water and trafficability while compaction lives in a separate chip strip as an unlabelled percent - no word band and no yield factor (field-desk.tsx:1197-1326; crop-plan.ts:149-160); the wet threshold is above the trafficability ceiling (C1) and compaction never degrades trafficability (C5)',
    );
    await expect(office.getByText('Field environment')).toBeVisible();
    await expect(office.getByText(/compaction/i).first()).toBeVisible();
    await expect(office.getByText(/yield factor/i).first()).toBeVisible();
    await expect(office.getByText(/\b(firm|heavy)\b/i).first()).toBeVisible();
  });

  test('A heavy pass on wet soil previews the compaction debit and the yield-factor change, and the settled value is posted afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order preview names the compaction debit even though the uplift helper already prices weight, tyre pressure, traffic lane and WFPS (soil-grading.ts:97-123); no projection is published at decision time (C7)',
    );
    await expect(office.getByText(/compaction debit/i)).toBeVisible();
    await expect(
      office.getByText(/yield factor.*before.*after|before.*after.*yield factor/i),
    ).toBeVisible();
  });

  test('Compaction persists across days and is visibly relieved by tillage, freeze-thaw or rooting - never reset by a notice expiring.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no compaction history or relief readout exists - the relief shares per tillage system, freeze-thaw and root relief are engine-only, and the alert is the only persistence story (tillage-policy.ts:24-59,130-166); an unconditional nightly x0.999 decay erodes ~30% a year (C4)',
    );
    await expect(office.getByText(/freeze-thaw/i).first()).toBeVisible();
    await expect(office.getByText(/relief/i).first()).toBeVisible();
  });

  test('The same compaction value is shown everywhere it is read: field card, operation preview, harvest summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: compactionAtHarvest is stamped on the harvest result and never read by the client, so the field card, operation preview and harvest summary cannot agree (crop-completion-harvest.ts:1583-1585); the engine itself reads one persisted value in settlement, the explain view, growth quality and the grid kernel (stage 5)',
    );
    await expect(office.getByText(/compaction at harvest/i)).toBeVisible();
    await expect(office.getByText(/yield factor/i).first()).toBeVisible();
  });

  test('The yield factor is labelled an estimate until harvest and the harvest summary attributes the loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no yield factor is shown at all, so it cannot be tagged a modelled estimate or reconciled at harvest - the engine curve is max(0.75, 1 - compaction x 0.6), flat at 0.75 from compaction 0.42 (stage 5)',
    );
    await expect(office.getByText(/modelled estimate/i)).toBeVisible();
    await expect(office.getByText(/up to \d+% of this yield/i)).toBeVisible();
  });

  test('A blocked pass names the next workable window or a valid alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: trafficability is a badge plus reason, but no next workable window is published and no lighter-implement or other-field alternative is offered (field-desk.tsx:1222-1231); a forced pass is priced in wear and fuel but not in compaction',
    );
    await expect(office.getByText(/next workable window/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /lighter implement|another field/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears in the order dialog; the field is chosen from a picker that shows name, acres and crop.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no field picker showing name, acres and crop, and fields are listed by raw id',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('combobox', { name: /field/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/acres/i).first()).toBeVisible();
  });

  test('The pass depth is bounded, unit-labelled and defaulted; the compaction bar is never an editable control.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no depth stepper exists with mm units, bounds and a default, and no compaction bar is rendered at all',
    );
    await expect(office.getByLabel(/depth/i).first()).toBeVisible();
    await expect(office.getByText(/\d+\s*mm/).first()).toBeVisible();
    await expect(
      office.getByRole('slider', { name: /compaction/i }),
    ).toHaveCount(0);
  });

  test('The order preview shows the deal - implement weight, compaction debit, yield factor before -> after - before Review, and the receipt repeats the settled values afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the order preview carries no implement weight, compaction debit or yield factor before -> after - implement_weight_kg is catalog data no client prints (equipment.ts:133-141)',
    );
    await expect(office.getByText(/implement weight/i)).toBeVisible();
    await expect(office.getByText(/compaction debit/i)).toBeVisible();
  });

  test('The compaction bar and trafficability pill at 360 px have no horizontal overflow, 44 px targets, and names that match their visible text; axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no compaction bar or trafficability pill with a matched accessible name renders in the desk',
    );
    await expect(
      office.getByRole('progressbar', { name: /compaction/i }),
    ).toBeVisible();
    await expect(office.getByText(/trafficab/i).first()).toBeVisible();
  });

  test('A test names the behaviour: a wet-soil pass previews a debit, the settled post differs from the estimate only by settlement, and the history records the pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no wet-soil pass preview, settled post or compaction history to compare',
    );
    await expect(
      office.getByText(/compaction.*estimate|estimate.*compaction/i),
    ).toBeVisible();
    await expect(
      office.getByText(/compaction.*history|history.*compaction/i),
    ).toBeVisible();
  });
});

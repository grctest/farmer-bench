import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  previewCalls,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Heat milk cold chain farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk dairy card, the tank panel,
 * the Weather strip, Dump notices in the journal, the Milk sale ticket, and
 * the season recap.
 *
 * Analysis (Partially supported): the Milk room already shows tank temperature
 * against the engine's own marks, dump share, cooler status and a milk sale
 * gate, with paid cool and service verbs, but there is no trend, no
 * hours-in-danger reading, no dump dialog with reason and receipt, and no milk
 * quality ticket before the sale.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/heat-milk-cold-chain-farmer):
 * Partially ready - the tank warms from ambient heat every tick, the dump share
 * is graded and paid cooling mutates the tank; findings 1 high, 6 medium,
 * 3 low (MC-01..MC-11).
 */
const prompt = loadPrompt('environmental-prompts/26-heat-milk-cold-chain-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The dairy card shows tank temperature, its trend and ambient heat before the tank passes the safe band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    // Results layer: the status read publishes the tank temperature, graded
    // dump share and ambient heat.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_dairy_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'the tank temperature is published').toContain('tankTempC');
      expect(text, 'the graded dump share is published').toContain(
        'dumpShare',
      );
      expect(text, 'ambient heat is published').toContain('ambientC');
    });
    test.fail(
      true,
      'gap: the Milk room gives one reading and a teaching-band paragraph - no sparkline, no hours in the danger zone, no volume in the tank, and no ambient heat joined to it (dairy-desk.tsx never imports weather); MC-02 notes ambient is the daily maximum in every phase',
    );
    await expect(office.getByText(/tank temperature/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cooling action previews its temperature effect and power cost and visibly changes the tank state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    // Results layer: the cool action is a real priced mutation the dry run
    // can preview.
    await engineSession(page, async (sessionId) => {
      const previews = await previewCalls(page.request, sessionId, [
        { name: 'manage_dairy', args: { action: 'cool_tank' } },
      ]);
      expect(previews.length, 'the cool action has a preview').toBeGreaterThan(
        0,
      );
    });
    test.fail(
      true,
      'gap: the cool and service verbs open the generic action dialog - no expected temperature drop against the safe band and no kWh cost is stated, and no tank state is shown to change (MC-07: no action ends an active cooler-failure event)',
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Cool');
    await page
      .locator('button[data-game-action="dairy-cool-tank"]')
      .click({ timeout: 5_000 })
      .catch(() => undefined);
    await expect(
      page.getByRole('dialog').getByText(/temperature drop|power cost/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Every dump names its reason and volume and leaves a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: dumpShare is a bare percentage and the engine dumps automatically - there is no player dump action with volume, reason and receipt, and the dump notice exists only in the engine (MC-01: a partial dump removes no held milk; MC-10: the night-emergency path fabricates and multiplies the dump loss)',
    );
    await expect(office.getByRole('button', { name: /dump/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The quality discount appears on the preview ticket before the sale is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: the milk sale gate exists but no preview ticket shows a quality band or discount rows - milk discounts are settled at the outlet, so the player first meets the haircut on the sale response (MC-06: the binary milking gate bypasses the graded dump discount)',
    );
    await expect(office.getByText(/quality discount/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cooling failure is stated plainly when no action can end it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cooling failure state renders (no herd has a cooler yet), and no plain sentence replaces a cooling toggle when no action can end the failure (MC-07: service cannot stop the failure rise because the event stays active)',
    );
    await expect(office.getByText(/cooling failure|cooler failed/i)).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('Tank, cooling setting and pickup slot are pickers; no tank id or raw time is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no tank picker, no cooling-setting picker and no pickup-slot picker (pickup only exists as an RNG stream and a COLLECTION_MISSED language entry)',
    );
    await expect(office.getByLabel(/pickup slot/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Dump volume is bounded by the saleable litres, defaults to the at-risk volume and requires a reason; the receipt keeps volume, reason and lost value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dump dialog, so no volume is bounded by saleable litres or defaulted to the at-risk volume, no reason is required and no receipt keeps volume, reason and lost value',
    );
    await expect(office.getByText(/at-risk|at risk volume/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The cooling preview shows the temperature effect and kWh cost as estimates, and the receipt shows the settled temperature.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cooling preview labels a temperature effect or kWh cost as an estimate, and no receipt shows the settled tank temperature',
    );
    await expect(office.getByText(/settled temperature/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the dairy card and dump dialog have no horizontal overflow and the actions are 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dump dialog and no dump action, so their 360 px fit and 44 px targets cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /dump/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the dump dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dump dialog to open, so axe cannot be run against it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /dump/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});

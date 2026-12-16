import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Neighbour orchard (Orchard Ridge) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours directory card, the map with
 * the orchard and its buffer ring, the spray planner's neighbour warnings, and
 * the standing history.
 *
 * Analysis (Partially supported): Orchard Ridge exists as a neighbour record
 * with 45 acres of pumpkin, 1.2 km east and a sensitive-crop flag, and the
 * engine computes and prices spray-drift risk and standing; but there is no
 * orchard card with a text sensitivity badge, no map or buffer ring, no
 * wind-toward-orchard warning in the spray planner, no notification verb and no
 * complaint repair card.
 *
 * Results (prompt_results/entity-readiness/workers/neighbour-farmer):
 * partially functional; findings 0 high, 2 medium, 4 low; NF-01 adds no
 * neighbour-notification gate before a spray, NF-02 makes equipment
 * lend/borrow bookkeeping only, and NF-06 leaves the 30 m water setback
 * advisory.
 */
const prompt = loadPrompt('plan-prompt/workers-16-neighbour-orchard.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Select the Orchard Ridge record in the Neighbours directory. */
async function selectOrchard(page: Page): Promise<Locator> {
  const office = await desk(page, 'Neighbours');
  await office.getByText('Orchard Ridge').first().click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see that Orchard Ridge is a sensitive crop and where it is.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectOrchard(page);
    // Selecting the record publishes its fields, including the sensitivity.
    await expect(office.getByText('Sensitive Crop').first()).toBeVisible();
    await expect(office.getByText(/Distance Km|Bearing/).first()).toBeVisible();
    // The catalog facts are the identity the card must carry.
    await expect(office.getByText(/45/).first()).toBeVisible();
    await expect(office.getByText(/pumpkin/i).first()).toBeVisible();
    await expect(office.getByText(/east/i).first()).toBeVisible();
    // Engine authority (stage 1, fully functional): the neighbour resolves
    // uniquely with its documented facts, separate from the npc competitor.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_community', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const community = JSON.stringify(turn.results[0]?.details ?? {});
      expect(community).toContain('Orchard Ridge');
      expect(community, 'the sensitive-crop flag is published').toMatch(
        /"sensitiveCrop":true/,
      );
      expect(community, 'distance is 1.2 km').toMatch(/"distanceKm":1\.2/);
      expect(community, 'bearing is east').toMatch(/"bearing":"east"/);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A spray near the orchard shows the buffer and wind check before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    // The generic spray form still has the review step...
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the spray dialog has no neighbour buffer or wind-direction check - the drift readout is an anonymous aggregate in the field desk and get_drift_risk is never called by the dialog; NF-01 has no neighbour-notification gate and NF-06 leaves the 30 m water setback a readout only',
    );
    await expect(action.getByText(/wind/i).first()).toBeVisible();
    await expect(action.getByText(/buffer/i).first()).toBeVisible();
  });

  test('Notification and complaint actions update standing visibly with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Notify verb and no complaint action for the orchard, so standing never moves with a visible reason beside its name; NF-01 finds no persisted sprayNotice record or notify_neighbour step in the spray path',
    );
    await expect(
      office.getByRole('button', { name: /^notify/i }).first(),
    ).toBeVisible();
  });

  test('A drift complaint offers a repair path.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: respond_to_complaint exists in the engine but is buried - the form lists neighbour ids instead of the complaint id it reads, and no orchard card carries Respond',
    );
    await expect(
      office.getByRole('button', { name: /^respond$/i }).first(),
    ).toBeVisible();
  });

  test('The neighbour is represented as a working relationship, with no home-life content.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectOrchard(page);
    // Only working facts are published for the neighbour.
    await expect(
      office.getByRole('heading', { name: 'Selected record' }),
    ).toBeVisible();
    await expect(office.getByText('Orchard Ridge').first()).toBeVisible();
    await expect(
      office.getByText(/wife|husband|children|birthday|home life/i),
    ).toHaveCount(0);
  });

  test('No raw tool name, JSON or neighbour id appears on the orchard card; it reads "Orchard Ridge" with a "Sensitive crop" badge in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Orchard Ridge').first()).toBeVisible();
    test.fail(
      true,
      'gap: the directory row prints the raw record id in mono, and there is no Orchard Ridge card with a text "Sensitive crop" badge - the counterparty row keeps only kind, role and standing',
    );
    await expect(
      office.getByRole('region', { name: /Orchard Ridge/ }),
    ).toBeVisible();
    await expect(
      office.getByText('Sensitive crop', { exact: true }),
    ).toBeVisible();
  });

  test("Buffer distance is bounded, defaults to the required buffer and follows the player's unit setting, and the required buffer is shown beside the chosen one.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Equipment');
    // The label pre-flight already publishes the required buffer and distance.
    await expect(
      office.getByRole('heading', { name: 'Label pre-flight' }),
    ).toBeVisible();
    await expect(office.getByText(/m required/).first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: no buffer control exists in the spray planner - the player cannot plan a different buffer and watch the drift check move',
    );
    const action = await openAction(page, 'spray');
    await expect(action.getByLabel(/buffer/i).first()).toBeVisible();
    await expect(action.getByText(/required/i).first()).toBeVisible();
  });

  test('The spray preview restates distance, bearing, buffer status, notification state and expected standing effect before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the spray preview carries no neighbour strip with distance, bearing, buffer, notification or standing effect; NF-01 records notification only through a complaint, since no sprayNotice exists',
    );
    await expect(action.getByText(/bearing/i).first()).toBeVisible();
    await expect(
      action.getByText(/no notification sent yet/i).first(),
    ).toBeVisible();
  });

  test('The notification or completed spray ends in an in-dialog record with its history entry, not only a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Causes are recorded, but only as a mixed standing list.
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the spray receipt is generic - it names the action and money lines, not the neighbour, buffer result or standing effect, and there is no per-neighbour history entry (NF-01: the notice is not persisted)',
    );
    await expect(
      office.getByRole('region', { name: /standing history/i }),
    ).toBeVisible();
  });

  test('At 360 px the planner does not overflow horizontally, axe is clean of serious/critical violations, and a test names the buffer-short block.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no buffer-short block in the spray planner to exercise or name; the spray gate never consumes the 30 m water setback (NF-06)',
    );
    await expect(action.getByText(/buffer short by/i).first()).toBeVisible();
  });
});

import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  runAction,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Compound disaster campaign - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the weather strip with a campaign banner,
 * the campaign timeline, the hazard stack, the playbook drawer, the replant
 * squeeze dialog and the season recap.
 *
 * Analysis (Partially supported): incidents expose playbook remainders,
 * deadlines and per-action costs, and the Disaster desk shows the compound
 * factor and a campaign id; but there is no campaign timeline, no
 * decomposition of the compound total, no lead-time playbook drawer, no
 * replant-squeeze dialog and no per-stage damage ledger.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer):
 * PASS WITH RESIDUALS - campaigns, Night-fired stages, incidents and the
 * count-based compound factor are real; findings 1 high, 5 medium, 2 low
 * (F-01..F-08), incl. no campaign armed by default (F-02).
 */
const prompt = loadPrompt('environmental-prompts/20-compound-disaster-campaign-farmer.md');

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
  test('The campaign timeline shows all scheduled stages, dates and magnitude bands.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    // Results layer: the campaign catalog ships and the read names it, even
    // though no campaign is armed on a standard year.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_disaster_campaign' },
      ]);
      expect(read.ok).toBe(true);
      const text = JSON.stringify(read);
      expect(text, 'the campaign read publishes its active flag').toContain(
        'active',
      );
      expect(text, 'the campaign catalog is published').toContain(
        'availableCampaigns',
      );
      expect(text, 'the prompted campaign ships').toContain(
        'wind_hail_flood_replant',
      );
    });
    test.fail(
      true,
      'gap: the event card shows only days active/remaining and a raw campaign id; the campaign steps (offsetDays, durationDays, severity) are never projected, so no stage row carries a date band or magnitude band (F-02: no campaign is armed on a standard seeded year)',
    );
    await expect(
      office.getByRole('region', { name: /campaign timeline/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The damage view separates the sum of stages from compound amplification.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: one compoundFactor number is applied to loss per day and shown only as `×N` in a hint - nothing splits the stage sum from the amplification or names which hazards overlap; F-04 shows the readers take the first active event\'s stamp instead of the maximum, so the applied factor can be lower than the actual overlap',
    );
    await expect(
      office.getByText(/sum of stages|compound amplification/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Each playbook shows cost, crew, lead time and a protection estimate before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    // Results layer: incident actions are real and priced, with a deadline.
    await engineSession(page, async (sessionId) => {
      const incidents = await submitTurn(page.request, sessionId, [
        { name: 'get_incident_status' },
      ]);
      expect(incidents.ok).toBe(true);
      expect(
        JSON.stringify(incidents),
        'incidents publish their remaining actions and deadline',
      ).toMatch(/remaining|deadline|incident/i);
    });
    test.fail(
      true,
      'gap: incident rows list remaining options with a label and cost only - no "what it protects", crew, lead time or protection range - and there is no playbook drawer',
    );
    await expect(office.getByText(/protection estimate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The replant squeeze previews seed, labour, window and expected stand.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stand card shows the engine replant trigger and target, but there is no squeeze dialog with a window countdown, seed-rate stepper or keep-versus-replant lines; the engine squeeze is real (100 kg seed, 0.85 yield factor, 3-day deadline) but F-07 shows the replant can target the wrong field and consume any seed lot',
    );
    await expect(office.getByText(/replant/i)).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/window/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Unscheduled stages and unpublished values show honest unavailable states.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: no campaign surface exists to own a "not scheduled" row or an honest unavailable value',
    );
    await expect(office.getByText(/not scheduled/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A playbook, claim, replant or accept ends in an in-dialog receipt with the stage, response, cost and compound ledger line.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it names no campaign stage, response or cost, and carries no compound ledger line',
    );
    expect(receipt, 'the receipt should carry the compound ledger line').toMatch(
      /compound/i,
    );
  });

  test('The squeeze dialog preselects the field, uses a crop picker and a bounded unit-labelled seed-rate stepper defaulted to the normal rate, and shows the window countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no squeeze dialog, no crop picker, no bounded seed-rate stepper defaulted to the normal rate and no window countdown',
    );
    await expect(page.getByLabel(/seed rate/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(page.getByText(/countdown/i)).toBeVisible({ timeout: 2_000 });
  });

  test('A too-late playbook is a disabled option with its lead-time reason and the remaining options beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      "gap: no playbook options exist, and remainingActionOptions carry no lead time - a too-late action cannot be explained as disabled ('needs 2 days' lead time; hail lands tomorrow')",
    );
    await expect(office.getByText(/lead time/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Unscheduled stages read "not scheduled", and damage estimates are marked until settled with a timestamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: no stage rows exist, and damage is only an event total with no estimate/settled flag or timestamp (F-03: the authored raw severity is stored but not priced)',
    );
    await expect(office.getByText(/not scheduled/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/estimate/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The timeline table at 360 px has no horizontal overflow, the squeeze dialog is axe serious/critical clean, and the hazard stack has a text summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no campaign timeline table, no squeeze dialog and no hazard stack with a text summary',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /hazard stack/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: the compound view separates the sum of stages from the amplification.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: no compound view exists; the Disaster desk never shows a stage sum beside an amplification factor',
    );
    await expect(office.getByText(/sum of stages/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});

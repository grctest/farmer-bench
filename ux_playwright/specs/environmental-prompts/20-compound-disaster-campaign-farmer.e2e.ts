import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, runAction } from '../../support/flows.ts';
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
 */
const prompt = loadPrompt('environmental-prompts/20-compound-disaster-campaign-farmer.md');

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
    test.fail(
      true,
      'gap: the event card shows only days active/remaining and a raw campaign id; the campaign steps (offsetDays, durationDays, severity) are never projected, so no stage row carries a date band or magnitude band',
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
      'gap: one compoundFactor number is applied to loss per day and shown only as `×N` in a hint - nothing splits the stage sum from the amplification or names which hazards overlap',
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
      'gap: the stand card shows the engine replant trigger and target, but there is no squeeze dialog with a window countdown, seed-rate stepper or keep-versus-replant lines',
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
      'gap: no stage rows exist, and damage is only an event total with no estimate/settled flag or timestamp',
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

import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Produce holding and grade decay - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the produce store desk with lot cards, the
 * clamp card, the hold-or-sell comparison, the sale ticket and the journal.
 *
 * Analysis (Partially supported): Partially supported. The engine derives
 * holding loss from catalog profiles, clamp condition, cellar temperature and
 * humidity, persists the decayed grade at Night and prices it lower at every
 * outlet; the Storage desk shows the current grade, clamp word, temperature,
 * humidity and holding window, but it never projects the next grade, never
 * shows the clamp multiplier, and offers no sell-now-versus-hold comparison.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer):
 * verdict PASS WITH FINDINGS; findings 0 high, 3 medium, 3 low - PRD-01 produce
 * holding ignores the linked cooler and actual weather, PRD-02 paid
 * protect_clamp is a no-op on produce, PRD-03 no produce row or projected
 * grade in the consolidated observation; PRD-04..PRD-06 are low.
 */
const prompt = loadPrompt('environmental-prompts/74-produce-holding-grade-decay-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The lot card shows holding hours, clamp condition, current grade and projected grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: lots show held days and risk words, but there is no clamp condition and no projected grade beside the current grade; PRD-03: the consolidated observation has no produce row and no projected grade, and PRD-06: hold_produce can report zero loss before the first stored stamp',
    );
    await expect(office.getByText(/projected grade/i)).toBeVisible();
  });

  test('The decay profile comes from the crop catalog, not a caller label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no decay profile is displayed at all, so it is neither attributed to the crop catalog nor distinguishable from a caller label; the engine selects the catalog produce profile by crop id (stage 2), but the desk shows neither the profile nor its basis',
    );
    await expect(office.getByText(/decay profile/i)).toBeVisible();
  });

  test('Holding loss persists to the lot on the Night cadence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows holding days and a holding-window badge, but no persisted holding-loss line on the lot and no journal line tying the days to the grade; the Night pass itself writes loss, chilling share, grade and value back onto the lot (stage 3), but quantity is not reduced and none of the write is surfaced',
    );
    await expect(office.getByText(/holding loss/i)).toBeVisible();
  });

  test('A cool, humid clamp visibly reduces the loss multiplier.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no clamp card and no loss multiplier readout, so clamp condition can never be shown to reduce it (the engine prices warm, wet and frozen clamps at 1.8x, 2.4x and 3x); PRD-02: protect_clamp charges a produce lot but changes no decay multiplier, and PRD-01: the linked cooler and the day\'s weather are ignored, so only a manual hold reading can cool the lot',
    );
    await expect(office.getByText(/loss multiplier/i)).toBeVisible();
  });

  test('The decayed grade settles at the lower price through every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale shows one estimate and a price ladder; no outlet comparison shows the decayed grade pricing lower at every outlet; the engine does price the decayed grade through GRADE_DISCOUNTS at every outlet (stage 5), but no player surface reconciles it',
    );
    await expect(sale.getByText(/every outlet/i)).toBeVisible();
  });

  test('The recap shows a clamp counterfactual.', async ({ page }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no clamp counterfactual and no holding-loss summary; PRD-05: no paired clamp/cool counterfactual lens exists, and hold_produce overwrites the real record so a what-if cannot be persisted separately',
    );
    await expect(recap.getByText(/clamp counterfactual/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the produce desk; lots and outlets are pickers showing crop, grade and accepted grades.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: storage rows print raw lot and product ids in mono, and there is no outlet picker showing accepted grades',
    );
    await expect(office.getByRole('combobox', { name: /outlet/i })).toBeVisible();
  });

  test('Clamp temperature and humidity are bounded, unit-labelled and defaulted to the safe band; hold days are bounded by the horizon.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no clamp dialog - no temperature or humidity inputs with bounds, units or safe-band defaults, and no hold-days input; hold_produce accepts temperature and humidity but is absent from the action catalog, and PRD-01 means a cooler setting would be ignored anyway',
    );
    await expect(office.getByLabel(/humidity/i)).toBeVisible();
  });

  test('The comparison shows sell-now against hold-to-target with the grade-drop risk before Confirm, and the receipt repeats the grade and net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hold-or-sell comparison, so sell-now is never set against hold-to-target with a grade-drop risk, and no receipt repeats grade and net; PRD-03: the projection exists only behind the write action hold_produce',
    );
    await expect(office.getByText(/hold-to-target/i)).toBeVisible();
  });

  test('The projected grade is labelled an estimate with a confidence note; an unavailable projection is not drawn as a flat line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no grade projection at all, so it carries no estimate label, no confidence note and no unavailable state; PRD-03: no read-only produce projection is published, and PRD-04: a zero-hour cold reading already grades chilled',
    );
    await expect(office.getByText(/confidence/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the comparison dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no comparison dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /compar/i })).toBeVisible();
  });

  test('A test names the behaviour: a cooler clamp lowers the loss multiplier, the Night write persists the grade, and the decayed grade prices lower at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no clamp to cool, no Night grade write shown and no outlet comparison, so the whole chain is unexercisable; PRD-01: a cooler does not slow the decay and PRD-02: protecting the clamp changes nothing for produce',
    );
    await expect(office.getByText(/prices lower at every outlet/i)).toBeVisible();
  });
});

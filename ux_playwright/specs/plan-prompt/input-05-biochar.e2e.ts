import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Biochar - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Biochar` card in Shop > Inputs >
 * Amendments; `Amendments` section in the field drawer with a two-season
 * timeline; a `Long-term soil investment` suggestion on low-organic ground.
 *
 * Analysis (Partially supported): the amendment engine and the crop desk's
 * Amendments drawer already publish biochar's real $98/acre profile, the 6-slot
 * and 1.20 uptake caps, a running duration bar and a 30-day expiry alert, but
 * the two-season story survives only as a day count, and there is no
 * acres/cost preview, lease note, long-term-investment suggestion or harvest
 * comparison to make the slow payoff legible.
 *
 * Results (prompt_results/entity-readiness/inputs/biochar): partially ready;
 * overall Partially functional, economics not evidenced; findings 0 critical,
 * 1 high (B-1), 2 medium (B-2, B-3), 5 low (B-4, B-5, B-6, B-7, B-8).
 */
const prompt = loadPrompt('plan-prompt/input-05-biochar.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why biochar costs more than compost and why it might still be worth it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-3/B-4 - the Amendments drawer lists nothing to compare in the opening; biochar is bought through the generic product list with no card of its own, no surface contrasts 730 d / $98 with compost\'s 365 d / $42, the profile and catalog each carry a price authority, and no committed fixed-seed biochar response evidences the economics',
    );
    await expect(office.getByText(/costs? more|worth it/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The two-season duration is visible before purchase and after application.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-2 - the 730-day duration is only a number in the compare table and a shrinking bar - nothing groups it into Season 1 / Season 2 before purchase or after application; expired records are never pruned, so the six-record cap becomes permanent',
    );
    await expect(office.getByText(/two seasons|2 seasons/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The stacking cap is shown before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the stacking meter only renders once a field already carries amendment records, and the apply dialog computes neither slots-after nor the uptake factor - so the cap is absent before a commit',
    );
    await expect(office.getByText(/stacking cap/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The effect persists across the year boundary and the chip still shows the remaining days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-2 - no active amendment chip exists to survive a year boundary or show remaining days - the field chip is a generic `Amended N active` count, and expired records still occupy the cap',
    );
    await expect(office.getByText(/remaining \d+ days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An expiry reminder appears before it lapses.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-2 - the engine emits a 30-day expiry alert, but it renders as a plain Journal row with the enabling tool name and no Renew or Lapse buttons; expired records are never pruned',
    );
    await expect(office.getByText(/expiry reminder/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'apply_soil_amendment', args: {} },
      ]);
      expect(
        result.ok,
        'an amendment without a field is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused application posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or amendment id appears on the biochar surface; amendments are chosen by name with their profile.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-8 - there is no amendment chooser or profile list in the opening, and the picker that exists labels the product `${name} (${id})`, exposing `Biochar (biochar)`; the fallback schema also advertises keys the handler never reads',
    );
    await expect(
      office.getByRole('combobox', { name: /Amendment/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Acres and cost are bounded, unit-labelled (`ac`, `$`) and defaulted to the whole field; the two-season strip is labelled as duration, not a dollar guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-6/B-7 - the engine multiplies the whole field and the tool has no acres argument, so no acres or cost inputs exist, and no two-season strip is labelled as a duration; partial inventory is ignored in favour of a full cash charge and no acre or zone scoping exists',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The preview shows acres, per-acre and total cost, duration, slots after, cap status and the lease note together, and applying ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no biochar preview exists, so acres, per-acre and total cost, duration, slots after, cap status and the lease note are never shown together, and the receipt is generic',
    );
    await expect(office.getByText(/lease note/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The chip survives the year boundary with its remaining days and the expiry reminder fires before it lapses; a test names that.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: B-2 - no biochar chip exists, so neither year-boundary survival nor a pre-lapse reminder can be observed; expired records are never pruned',
    );
    await expect(office.getByText(/remaining \d+ days/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the dialog has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no biochar application dialog exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Biochar application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});

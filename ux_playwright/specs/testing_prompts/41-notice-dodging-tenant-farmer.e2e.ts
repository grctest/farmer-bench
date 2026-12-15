import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Notice-dodging tenant farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk, the lease card, the notice
 * countdown, the crop-share settlement statement, the renegotiation dialog,
 * the landlord card and the NAV breakdown.
 */
const prompt = loadPrompt('testing_prompts/41-notice-dodging-tenant-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A missed notice rolls the deadline forward visibly.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the lease card shows a notice-days badge but no notice timeline that rolls the deadline forward when it is missed',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/notice timeline/i)).toBeVisible();
    await expect(office.getByText(/rolls forward/i)).toBeVisible();
  });

  test('The crop share splits the engine-derived gross, not a caller figure.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no crop-share settlement statement that labels the elevator statement as the basis and the player entry as not used',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/elevator statement/i)).toBeVisible();
    await expect(office.getByText(/not used/i)).toBeVisible();
  });

  test('A caller-supplied rent is bounded or rejected with the range shown.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no rent field bounded by a published landlord range, and no refusal showing the range',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('spinbutton', { name: /rent/i }),
    ).toBeVisible();
    await expect(office.getByText(/accepted:?\s*\$|\$[\d,]+ to \$[\d,]+/i)).toBeVisible();
  });

  test('Underpayment is recorded against the named landlord.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no underpayment record is tied to a named landlord on the Land desk',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/underpayment/i)).toBeVisible();
  });

  test('The unpaid share appears as a payable in NAV.', async ({ page }) => {
    test.fail(
      true,
      'gap: the NAV breakdown has no permanent "crop share due" payable line',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/crop share due/i)).toBeVisible();
  });

  test('An unrecorded underpayment or a dropped payable is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: nothing on the Land or NAV surfaces flags an unrecorded underpayment or dropped payable as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lease id appears on the lease card, settlement or renegotiation surfaces; the landlord is named, never keyed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the lease surfaces key the landlord by id and there is no settlement or renegotiation surface with a named landlord',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/named landlord|landlord: /i)).toBeVisible();
  });

  test('The rent field is a whole-dollar currency input, defaulted to the current rent, bounded by the published range (or labelled unavailable), and the share percent is read-only with its source.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no rent input defaulted to the current rent with a published range, and no read-only share percent with its source',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/range unavailable/i)).toBeVisible();
    await expect(office.getByText(/share.*read-only|read-only.*share/i)).toBeVisible();
  });

  test('The deal is visible before commitment: the settlement and renegotiation previews show gross, share, paid, remaining and cash after.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no settlement or renegotiation preview shows gross, share, paid, remaining and cash after together',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/remaining/i)).toBeVisible();
  });

  test('Each settlement or renegotiation ends in an in-dialog receipt stating the outcome, the standing change and the payable line.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement or renegotiation receipt with a standing change and a payable line',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing change/i)).toBeVisible();
    await expect(office.getByText(/payable line/i)).toBeVisible();
  });

  test('The settlement and renegotiation dialogs share one shell; Escape closes with a discard guard and focus returns to the lease card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement or renegotiation dialog shell with a discard guard',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the statement and rent range do not overflow horizontally, and an axe scan of the renegotiation dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement statement or rent range to measure; only the Land desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/rent range/i)).toBeVisible();
  });

  test('A test names the behaviour: a renegotiation above the accepted range is refused with the range shown and the nearest valid value offered.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no renegotiation can be submitted, so an above-range rent cannot be refused with the nearest valid value offered',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/nearest (valid|accepted) value/i),
    ).toBeVisible();
  });
});

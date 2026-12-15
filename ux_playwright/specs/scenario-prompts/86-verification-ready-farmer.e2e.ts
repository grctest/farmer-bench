import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Verification-ready farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Audit desk with the Duty calendar,
 * Chain-audit report, Check launcher, Findings list and Audit-packet preview;
 * the Records drawer; suggestion cards ("A critical task is unreviewed and
 * will fail closed tonight"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/86-verification-ready-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every duty row names its enabling tool and its window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Programs desk lists program records...
    await expect(office.getByText('Program records').first()).toBeVisible();
    // ...but there is no duty calendar with windows and enabling tools.
    test.fail(
      true,
      'gap: there is no duty calendar, so no duty row names its window or its enabling tool',
    );
    await expect(
      office.getByRole('region', { name: /duty calendar/i }),
    ).toBeVisible();
  });

  test('A chain-audit row requires a valid chain and duty and is bounded.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no chain-audit form or report, so no valid chain/duty pair is required and no evidence is bounded',
    );
    await expect(
      office.getByRole('region', { name: /chain audit/i }),
    ).toBeVisible();
  });

  test('All eight check kinds are launchable with their prerequisites explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no check launcher listing the eight kinds with their prerequisites',
    );
    await expect(
      office.getByRole('region', { name: /check launcher/i }),
    ).toBeVisible();
  });

  test('Every evidence row shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no evidence viewer with a provenance chip per record',
    );
    await expect(office.getByText(/filed by/i).first()).toBeVisible();
  });

  test('A finding shows its price before the rework order is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no finding card, so no price is shown before a rework order',
    );
    await expect(office.getByText(/priced, not posted/i).first()).toBeVisible();
  });

  test('The packet preview distinguishes complete, missing and waived evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit-packet preview with complete, missing and waived counts',
    );
    await expect(
      office.getByRole('region', { name: /audit packet/i }),
    ).toBeVisible();
  });

  test('No raw tool ID, JSON, duty code or record id appears on the Audit desk; duties and checks read by their names, and an id appears only as secondary text in the evidence viewer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the program records list leads with raw ids in mono, and there is no duty or check list reading by name',
    );
    await expect(office.getByText(/duty calendar/i).first()).toBeVisible();
  });

  test('Chain, duty, check kind and field are pickers; the invalid pairs stay listed with their reason; operator minutes and prices carry units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit form with chain, duty, check kind and field pickers, so invalid pairs cannot stay listed',
    );
    await expect(
      office.getByRole('combobox', { name: /chain/i }),
    ).toBeVisible();
  });

  test('The check preview shows prerequisites, operator minutes, cost and the finding price if it fails before launching, and the current audit state beside the choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no check preview with prerequisites, operator minutes, cost and finding price',
    );
    await expect(office.getByText(/operator minutes/i).first()).toBeVisible();
  });

  test('Every audit action ends in an in-dialog receipt with `Do another`; a finding is labelled priced until its rework order is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit action receipt with `Do another` and no priced-until-posted label',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('"No records returned" and "0 findings" are worded differently; a machine-filed entry is marked on its face.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: neither wording exists - there is no findings count and no machine-filed marker on any entry',
    );
    await expect(office.getByText(/no records returned/i).first()).toBeVisible();
    await expect(office.getByText(/machine-filed/i).first()).toBeVisible();
  });

  test('The desk and check form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no check form to render at 360 px or axe-scan; only the Programs desk exists inside the office dialog',
    );
    await expect(
      office.getByRole('region', { name: /check launcher/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: a chain-audit row with an invalid chain/duty pair is refused with the pair named, and a priced finding does not change cash until the rework order posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no chain-audit row can be submitted and no finding can be priced, so neither behaviour can be exercised',
    );
    await expect(office.getByText(/invalid.*pair|pair.*invalid/i).first()).toBeVisible();
  });
});

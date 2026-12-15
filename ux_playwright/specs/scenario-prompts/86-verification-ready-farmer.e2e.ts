import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Verification-ready farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Audit desk with the Duty calendar,
 * Chain-audit report, Check launcher, Findings list and Audit-packet preview;
 * the Records drawer; suggestion cards ("A critical task is unreviewed and
 * will fail closed tonight"); journal and inbox results.
 *
 * Analysis (Partially supported): the pieces are scattered across three desks
 * (duty readiness on People, probe findings and chain cards on Integrity,
 * check kinds on Contractors) and the engine already builds a chain-audit
 * report, verification readout, clean-audit credit and inspection packet, but
 * there is no Audit desk, no duty calendar, no provenance-chipped evidence
 * viewer and no packet preview, so a student cannot assemble the story the
 * prompt asks them to prove.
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
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The People desk carries the duty count (and overdue ids) on a worker card.
    await expect(office.getByText(/Duties \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no duty calendar - duty windows, enabling tools and operator minutes are not in the desk projection at all, only a duty count and overdue ids on the People worker card',
    );
    const calendar = office.getByRole('region', { name: /duty calendar/i });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByText(/window/i).first()).toBeVisible();
    await expect(calendar.getByText(/operator minutes/i).first()).toBeVisible();
  });

  test('A chain-audit row requires a valid chain and duty and is bounded.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /^Try it/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: chain and duty are free inputs validated only on submit, and no report lists the recorded rows - the player learns the valid pair only from a rejection',
    );
    const chain = office.getByRole('combobox', { name: 'Chain' });
    const duty = office.getByRole('combobox', { name: 'Duty' });
    await expect(chain).toBeVisible();
    await expect(duty).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: 'Status' }),
    ).toBeVisible();
    await expect(office.getByText(/evidence requirement/i).first()).toBeVisible();
  });

  test('All eight check kinds are launchable with their prerequisites explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field-verification panel is where the check verbs live.
    await expect(office.getByText('Field verification').first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Verify field' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Verification status' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the check launcher is buried in the contractor verification panel and prerequisites are discovered only after the run - the eight kinds are not listed with their prerequisites before selection',
    );
    const launcher = office.getByRole('region', { name: /check launcher/i });
    await expect(launcher).toBeVisible();
    for (const kind of [
      /dig/i,
      /stand count/i,
      /coverage/i,
      /spray card/i,
      /loss/i,
      /bin probe/i,
      /feed audit/i,
      /calibration/i,
    ]) {
      await expect(launcher.getByText(kind).first()).toBeVisible();
    }
    await expect(launcher.getByText(/prerequisite/i).first()).toBeVisible();
  });

  test('Every evidence row shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Guard summary').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no evidence viewer with a provenance chip - the Records drawer is an id browser ("Every id the farm knows about") and machine-filed and player-filed evidence are indistinguishable',
    );
    await expect(office.getByText(/filed by you/i).first()).toBeVisible();
    await expect(office.getByText(/filed by the machine/i).first()).toBeVisible();
  });

  test('A finding shows its price before the rework order is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Findings card exists, but it lists client-side probes only.
    await expect(office.getByText('Findings').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity Findings are client probes from NAV residual, cash difference and duplicate ids - no engine-priced missing-record finding reaches the player, and there is no rework order',
    );
    await expect(office.getByText(/priced, not posted/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /close with rework order/i }),
    ).toBeVisible();
  });

  test('The packet preview distinguishes complete, missing and waived evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Guard summary').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit-packet preview even though compile_audit_packet returns the inspector sections and the seeded draw - nothing renders it',
    );
    const packet = office.getByRole('region', { name: /audit packet/i });
    await expect(packet).toBeVisible();
    await expect(packet.getByText(/complete/i).first()).toBeVisible();
    await expect(packet.getByText(/missing/i).first()).toBeVisible();
    await expect(packet.getByText(/waived/i).first()).toBeVisible();
  });

  test('No raw tool ID, JSON, duty code or record id appears on the Audit desk; duties and checks read by their names, and an id appears only as secondary text in the evidence viewer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Guard summary').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Audit desk, and the Integrity desk prints raw tool names in monospace (the phase-lock row) instead of duties and checks by name',
    );
    await noEngineIds(page);
    await expect(office.getByText(/duty calendar/i).first()).toBeVisible();
  });

  test('Chain, duty, check kind and field are pickers; the invalid pairs stay listed with their reason; operator minutes and prices carry units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit form with chain, duty, check kind and field pickers, so invalid pairs cannot stay listed with a reason and operator minutes and prices have no unit-labelled surface',
    );
    await expect(
      office.getByRole('combobox', { name: /chain/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /check kind/i }),
    ).toBeVisible();
    await expect(office.getByText(/operator minutes/i).first()).toBeVisible();
  });

  test('The check preview shows prerequisites, operator minutes, cost and the finding price if it fails before launching, and the current audit state beside the choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field verification').first()).toBeVisible();
    test.fail(
      true,
      'gap: the verify_field form has no preview of prerequisites, operator minutes, cost or the finding price - and no current audit state sits beside the choice',
    );
    await expect(office.getByText(/operator minutes/i).first()).toBeVisible();
    await expect(office.getByText(/finding price/i).first()).toBeVisible();
  });

  test('Every audit action ends in an in-dialog receipt with `Do another`; a finding is labelled priced until its rework order is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Findings').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit action receipt with `Do another` and no priced-until-posted label on a finding',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
    await expect(office.getByText(/priced/i).first()).toBeVisible();
  });

  test('"No records returned" and "0 findings" are worded differently; a machine-filed entry is marked on its face.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Findings').first()).toBeVisible();
    test.fail(
      true,
      'gap: neither wording exists - there is no findings count distinguishing an empty search from a clean result, and no machine-filed marker on any entry',
    );
    await expect(office.getByText(/no records returned/i).first()).toBeVisible();
    await expect(office.getByText(/0 findings/i).first()).toBeVisible();
    await expect(office.getByText(/machine-filed/i).first()).toBeVisible();
  });

  test('The desk and check form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Guard summary').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no check form to render at 360 px or axe-scan, and the Audit desk the criterion names does not exist',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /check launcher/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a chain-audit row with an invalid chain/duty pair is refused with the pair named, and a priced finding does not change cash until the rework order posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Findings').first()).toBeVisible();
    test.fail(
      true,
      'gap: no chain-audit row can be submitted and no finding can be priced from the desk, so neither the named invalid pair nor the unchanged cash line can be observed',
    );
    await expect(
      office.getByText(/invalid.*pair|pair.*invalid/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/cash/i).first()).toBeVisible();
  });
});

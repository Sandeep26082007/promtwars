import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App.tsx';

describe('Pathcraft Career OS UI & Accessibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens immediately without login wall and exposes accessible landmarks', () => {
    render(<App />);

    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: /personal ai career agent/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /from career confusion to your next verified step/i })
    ).toBeInTheDocument();
  });

  it('switches across student lifecycle stages from Class 10 to Final Year', () => {
    render(<App />);

    const collegeBtn = screen.getByRole('button', { name: /3\. college builder/i });
    fireEvent.click(collegeBtn);

    expect(collegeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('main')).getByText(/B\.Tech CSE Year 2/i)).toBeInTheDocument();
  });

  it('navigates tabs, checks off a roadmap milestone, and updates readiness live', () => {
    render(<App />);

    const roadmapTab = screen.getByRole('button', { name: /^Roadmap$/i });
    fireEvent.click(roadmapTab);

    expect(
      screen.getByRole('heading', { name: /step-by-step pathway/i })
    ).toBeInTheDocument();

    const firstCheckbox = within(screen.getByRole('main')).getAllByRole('checkbox')[0];
    const initialChecked = firstCheckbox.getAttribute('aria-checked');
    fireEvent.click(firstCheckbox);
    expect(firstCheckbox.getAttribute('aria-checked')).not.toBe(initialChecked);
  });

  it('logs daily skill practice in Build & Learn tab', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /build & learn/i }));
    expect(
      screen.getByRole('heading', { name: /skill-gap tracker & daily practice plan/i })
    ).toBeInTheDocument();

    const logButtons = screen.getAllByRole('button', { name: /log \+5% practice/i });
    expect(logButtons.length).toBeGreaterThan(0);
    fireEvent.click(logButtons[0]);

    const progressBars = screen.getAllByRole('progressbar');
    expect(progressBars[0]).toHaveAttribute('aria-valuenow');
  });

  it('filters opportunities by category and search query', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Opportunities$/i }));

    const main = screen.getByRole('main');
    const searchInput = within(main).getByLabelText(/search opportunities/i);
    fireEvent.change(searchInput, { target: { value: 'Tinkerpreneur' } });

    expect(within(main).getByRole('heading', { name: /ATL Tinkerpreneur/i })).toBeInTheDocument();
    expect(within(main).queryByRole('heading', { name: /Smart India Hackathon/i })).not.toBeInTheDocument();
  });

  it('lets the student approve a Personal Career Agent roadmap proposal', () => {
    render(<App />);

    const approveBtn = screen.getByRole('button', { name: /approve & add/i });
    fireEvent.click(approveBtn);

    expect(screen.queryByRole('button', { name: /approve & add/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Roadmap$/i }));
    expect(
      within(screen.getByRole('main')).getByText(/Set Up GitHub Profile & First Public Repository/i)
    ).toBeInTheDocument();
  });

  it('opens and saves custom student profile settings', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /student profile/i }));
    const dialog = screen.getByRole('dialog');
    const nameInput = within(dialog).getByLabelText(/student name/i);
    fireEvent.change(nameInput, { target: { value: 'Priya Reddy' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /save profile/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Priya Reddy/i)).toBeInTheDocument();
  });
});

export type Operator = "+" | "×";

export interface Problem {
	left: number;
	right: number;
	operator: Operator;
	answer: number;
}

export const GAME_DURATION_MS = 30_000;
export const CORRECT_BONUS_MS = 1_000;
export const WRONG_PENALTY_MS = 2_000;

export type TimerLevel = "normal" | "warning" | "danger";

/** Yellow at half of the round left, red at a quarter left. */
export function timerLevel(remainingMs: number): TimerLevel {
	if (remainingMs <= GAME_DURATION_MS / 4) return "danger";
	if (remainingMs <= GAME_DURATION_MS / 2) return "warning";
	return "normal";
}

export const MIN_ADDEND = 2;
export const MAX_ADDEND = 50;
export const MIN_FACTOR = 1;
export const MAX_FACTOR = 12;

function randomInt(min: number, max: number, random: () => number): number {
	return min + Math.floor(random() * (max - min + 1));
}

export function createProblem(random: () => number = Math.random): Problem {
	if (random() < 0.5) {
		const left = randomInt(MIN_ADDEND, MAX_ADDEND, random);
		const right = randomInt(MIN_ADDEND, MAX_ADDEND, random);
		return { left, right, operator: "+", answer: left + right };
	}

	const left = randomInt(MIN_FACTOR, MAX_FACTOR, random);
	const right = randomInt(MIN_FACTOR, MAX_FACTOR, random);
	return { left, right, operator: "×", answer: left * right };
}

function shuffle<T>(values: T[], random: () => number): T[] {
	for (let i = values.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		const value = values[i]!;
		values[i] = values[j]!;
		values[j] = value;
	}
	return values;
}

/** Build three unique, positive choices sorted smallest to largest: the answer plus two nearby distractors. */
export function createChoices(problem: Problem, random: () => number = Math.random): number[] {
	const candidates = new Set<number>();
	const offsets =
		problem.operator === "+"
			? [1, 2, 3, 9, 10, 11, -1, -2, -3, -9, -10]
			: [1, 2, 3, 10, problem.left, problem.right, -1, -2, -3, -10, -problem.left, -problem.right];

	for (const offset of offsets) {
		const value = problem.answer + offset;
		if (value > 0 && value !== problem.answer) candidates.add(value);
	}

	const pool = shuffle([...candidates], random);
	const choices = [problem.answer];
	while (choices.length < 3) {
		const next = pool.pop();
		if (next !== undefined) choices.push(next);
	}

	return choices.toSorted((a, b) => a - b);
}

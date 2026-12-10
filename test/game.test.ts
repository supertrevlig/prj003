import { describe, expect, it } from "vite-plus/test";
import {
	CORRECT_BONUS_MS,
	createChoices,
	createProblem,
	GAME_DURATION_MS,
	MAX_ADDEND,
	MAX_FACTOR,
	MIN_ADDEND,
	MIN_FACTOR,
	timerLevel,
	WRONG_PENALTY_MS,
} from "../src/game.ts";

/** Deterministic random source so large sample tests are reproducible. */
function seededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state += 0x6d2b79f5;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

describe("MathQuiz timing", () => {
	it("matches the 30 second round with a 1 second bonus and 2 second penalty", () => {
		expect(GAME_DURATION_MS).toBe(30_000);
		expect(CORRECT_BONUS_MS).toBe(1_000);
		expect(WRONG_PENALTY_MS).toBe(2_000);
	});

	it("turns yellow at half time and red at a quarter left", () => {
		expect(timerLevel(GAME_DURATION_MS)).toBe("normal");
		expect(timerLevel(15_001)).toBe("normal");
		expect(timerLevel(15_000)).toBe("warning");
		expect(timerLevel(7_501)).toBe("warning");
		expect(timerLevel(7_500)).toBe("danger");
		expect(timerLevel(0)).toBe("danger");
	});
});

describe("problem generation", () => {
	it("keeps numbers in the elementary-school range and computes the answer", () => {
		const random = seededRandom(7);
		let additions = 0;
		let multiplications = 0;

		for (let i = 0; i < 3_000; i++) {
			const problem = createProblem(random);
			expect(Number.isInteger(problem.left)).toBe(true);
			expect(Number.isInteger(problem.right)).toBe(true);
			expect(Number.isInteger(problem.answer)).toBe(true);

			if (problem.operator === "+") {
				additions++;
				expect(problem.left).toBeGreaterThanOrEqual(MIN_ADDEND);
				expect(problem.right).toBeGreaterThanOrEqual(MIN_ADDEND);
				expect(problem.left).toBeLessThan(MAX_ADDEND + 1);
				expect(problem.right).toBeLessThan(MAX_ADDEND + 1);
				expect(problem.answer).toBe(problem.left + problem.right);
			} else {
				multiplications++;
				expect(problem.operator).toBe("×");
				expect(problem.left).toBeGreaterThanOrEqual(MIN_FACTOR);
				expect(problem.right).toBeGreaterThanOrEqual(MIN_FACTOR);
				expect(problem.left).toBeLessThanOrEqual(MAX_FACTOR);
				expect(problem.right).toBeLessThanOrEqual(MAX_FACTOR);
				expect(problem.answer).toBe(problem.left * problem.right);
			}
		}

		expect(additions).toBeGreaterThan(1_000);
		expect(multiplications).toBeGreaterThan(1_000);
	});

	it("builds three unique positive choices sorted smallest to largest", () => {
		const random = seededRandom(21);

		for (let i = 0; i < 3_000; i++) {
			const problem = createProblem(random);
			const choices = createChoices(problem, random);

			expect(choices).toHaveLength(3);
			expect(new Set(choices).size).toBe(3);
			expect(choices).toContain(problem.answer);
			expect(choices.filter((choice) => choice === problem.answer)).toHaveLength(1);
			expect(choices).toEqual([...choices].sort((a, b) => a - b));

			for (const choice of choices) {
				expect(Number.isInteger(choice)).toBe(true);
				expect(choice).toBeGreaterThan(0);
			}
		}
	});

	it("keeps multiplication answers within the 1-12 factor tables", () => {
		const random = seededRandom(3);

		for (let i = 0; i < 500; i++) {
			const problem = createProblem(random);
			if (problem.operator !== "×") continue;

			expect(problem.left).toBeGreaterThanOrEqual(1);
			expect(problem.left).toBeLessThanOrEqual(12);
			expect(problem.right).toBeGreaterThanOrEqual(1);
			expect(problem.right).toBeLessThanOrEqual(12);
			expect(problem.answer).toBeLessThanOrEqual(144);
		}
	});
});

import "./style.css";
import {
	CORRECT_BONUS_MS,
	createChoices,
	createProblem,
	GAME_DURATION_MS,
	timerLevel,
	WRONG_PENALTY_MS,
	type Problem,
} from "./game";

type Phase = "playing" | "over";

const FEEDBACK_MS = 420;

function query<T extends Element>(selector: string): T {
	const element = document.querySelector<T>(selector);
	if (!element) throw new Error(`Missing element: ${selector}`);
	return element;
}

const timer = query<HTMLDivElement>("#timer");
const timerFill = query<HTMLDivElement>("#timer-fill");
const problemElement = query<HTMLDivElement>("#problem");
const answersElement = query<HTMLDivElement>("#answers");
const scoreElement = query<HTMLSpanElement>("#score");
const scoreChip = query<HTMLDivElement>("#score-chip");
const overlay = query<HTMLDivElement>("#overlay");
const finalScore = query<HTMLDivElement>("#final-score");
const againButton = query<HTMLButtonElement>("#again");

let phase: Phase = "over";
let locked = true;
let score = 0;
let deadline = 0;
let currentProblem: Problem | null = null;
let animationFrame = 0;
let feedbackTimer: number | undefined;
let lastShownSecond = -1;

function answerButtons(): HTMLButtonElement[] {
	return [...answersElement.querySelectorAll<HTMLButtonElement>("button.answer")];
}

function setTimer(remainingMs: number): void {
	const ratio = Math.max(0, Math.min(1, remainingMs / GAME_DURATION_MS));
	timerFill.style.transform = `scaleX(${ratio})`;

	const level = timerLevel(remainingMs);
	timer.classList.toggle("is-warn", level === "warning");
	timer.classList.toggle("is-low", level === "danger");

	const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
	if (seconds !== lastShownSecond) {
		lastShownSecond = seconds;
		timer.setAttribute("aria-valuenow", String(Math.min(GAME_DURATION_MS / 1000, seconds)));
		timer.setAttribute("aria-valuetext", `${seconds} seconds left`);
	}
}

function tick(now: number): void {
	if (phase !== "playing") return;

	const remaining = deadline - now;
	if (remaining <= 0) {
		setTimer(0);
		endGame();
		return;
	}

	setTimer(remaining);
	animationFrame = requestAnimationFrame(tick);
}

function makeButton(value: number): HTMLButtonElement {
	const button = document.createElement("button");
	button.className = "answer";
	button.type = "button";
	button.textContent = String(value);
	button.addEventListener("click", () => chooseAnswer(value, button));
	return button;
}

function nextProblem(): void {
	const problem = createProblem();
	currentProblem = problem;

	const left = document.createElement("span");
	left.className = "term";
	left.textContent = String(problem.left);

	const operator = document.createElement("span");
	operator.className = "operator";
	operator.textContent = problem.operator;

	const right = document.createElement("span");
	right.className = "term";
	right.textContent = String(problem.right);

	problemElement.replaceChildren(left, operator, right);
	answersElement.replaceChildren(...createChoices(problem).map(makeButton));

	locked = false;
}

function chooseAnswer(value: number, button: HTMLButtonElement): void {
	if (phase !== "playing" || locked || !currentProblem) return;
	if (performance.now() >= deadline) {
		endGame();
		return;
	}

	const isCorrect = value === currentProblem.answer;
	button.classList.add(isCorrect ? "correct" : "wrong");
	button.disabled = true;

	if (isCorrect) {
		locked = true;
		for (const answer of answerButtons()) answer.disabled = true;

		score += 1;
		scoreElement.textContent = String(score);
		deadline += CORRECT_BONUS_MS;
		scoreChip.classList.remove("bump");
		void scoreChip.offsetWidth;
		scoreChip.classList.add("bump");

		feedbackTimer = window.setTimeout(() => {
			feedbackTimer = undefined;
			if (phase === "playing") nextProblem();
		}, FEEDBACK_MS);
	} else {
		deadline -= WRONG_PENALTY_MS;
	}
}

function endGame(): void {
	phase = "over";
	locked = true;
	cancelAnimationFrame(animationFrame);

	if (feedbackTimer !== undefined) {
		clearTimeout(feedbackTimer);
		feedbackTimer = undefined;
	}

	setTimer(0);
	for (const answer of answerButtons()) answer.disabled = true;

	finalScore.textContent = String(score);
	overlay.hidden = false;
	againButton.focus({ preventScroll: true });
}

function startGame(): void {
	cancelAnimationFrame(animationFrame);
	if (feedbackTimer !== undefined) {
		clearTimeout(feedbackTimer);
		feedbackTimer = undefined;
	}

	phase = "playing";
	score = 0;
	deadline = performance.now() + GAME_DURATION_MS;
	lastShownSecond = -1;

	scoreElement.textContent = "0";
	overlay.hidden = true;
	setTimer(GAME_DURATION_MS);
	nextProblem();

	animationFrame = requestAnimationFrame(tick);
}

againButton.addEventListener("click", startGame);

startGame();

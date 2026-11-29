import { type Colors, clamp01, ease, FONT, lerp, palette, useCanvasScene } from "@/materials/shared";

// 이력 저장소가 한동안 멈췄을 때, 발송과 이력을 한 흐름에 묶은 쪽과 이벤트로 끊은 쪽을 나란히 재생한다.
// 위: 이력을 쓰고 확인한 뒤에야 발송을 마치므로 저장소가 멈추면 발송도 멈춘다. 두 카운터는 늘 같다.
// 아래: 이벤트만 발행하고 기다리지 않으므로 발송은 계속된다. 실패한 이벤트는 발송 흐름 밖에서 재시도하고,
// 저장소가 돌아오기 전에 재시도마저 끝난 이벤트만큼 이력이 빈다.
const HEIGHT = 312;
const UNTIL = [3200, 4700, 6200, 8000, 10400, 14000];
const CYCLE = 14000;

const SLOT = 800; // 작업이 시작되는 간격
const API_END = 300; // 작업 시작부터 워커 → 외부 API가 끝나는 시각
const PUBLISH = 350; // 이력 쪽으로 넘기기 시작하는 시각
const STORE_END = 650; // 워커 → 이력 저장소가 끝나는 시각
const DOWN = 3200;
const UP = 8000;
const RETRY = 2400; // 끊은 쪽이 발송 흐름 밖에서 재시도하는 기간
const RESUME = 150;
const STOP = 10500; // 이 시각부터는 새 작업을 시작하지 않는다

const isDown = (t: number) => t >= DOWN && t < UP;

type TiedJob = { start: number; arrive: number; done: number; blocked: boolean };
type CutJob = {
	start: number;
	publish: number;
	arrive: number;
	failed: boolean;
	retryAt: number | null;
	stored: number | null;
	lostAt: number | null;
};

// 묶은 쪽: 이력 쓰기가 확인되어야 작업이 끝나고, 그다음에야 새 작업이 시작된다.
function buildTied(): TiedJob[] {
	const jobs: TiedJob[] = [];
	for (let s = 0; s < STOP; ) {
		const arrive = s + STORE_END;
		const blocked = isDown(arrive);
		const done = blocked ? UP + RESUME : arrive;
		jobs.push({ start: s, arrive, done, blocked });
		s = Math.max(s + SLOT, done + RESUME);
	}
	return jobs;
}

// 끊은 쪽: 작업은 같은 간격으로 계속 나가고, 이벤트가 저장되는지는 따로 정해진다.
function buildCut(): CutJob[] {
	const jobs: CutJob[] = [];
	let retried = 0;
	for (let s = 0; s < STOP; s += SLOT) {
		const arrive = s + STORE_END;
		const failed = isDown(arrive);
		let retryAt: number | null = null;
		let stored: number | null = failed ? null : arrive;
		let lostAt: number | null = null;
		if (failed && arrive + RETRY > UP) {
			retryAt = UP + retried * RESUME;
			stored = retryAt + 300;
			retried += 1;
		} else if (failed) {
			lostAt = arrive + RETRY;
		}
		jobs.push({ start: s, publish: s + PUBLISH, arrive, failed, retryAt, stored, lostAt });
	}
	return jobs;
}

const TIED = buildTied();
const CUT = buildCut();

const LABELS = {
	ko: {
		lanes: ["묶은 경우", "끊은 경우"],
		subs: ["이력을 쓰고 확인한 뒤 발송을 마친다", "이벤트만 발행하고 저장을 기다리지 않는다"],
		worker: "워커",
		api: "외부 API",
		store: "이력 저장소",
		up: "정상",
		down: "멈춤",
		blocked: "이력 대기",
		retrying: (n: number) => `재시도 ${n}건`,
		noHistory: "이력 없음",
		counter: (sent: number, hist: number) => `발송 ${sent}건 · 이력 ${hist}건`,
		captions: [
			"① 두 쪽 모두 보내고 이력을 남긴다",
			"② 저장소가 멈추자 묶은 쪽은 발송도 멈춘다",
			"③ 끊은 쪽은 계속 보내고 따로 재시도한다",
			"④ 재시도마저 실패한 이벤트는 사라진다",
			"⑤ 저장소가 돌아오면 묶은 쪽도 다시 나간다",
			"⑥ 끊은 쪽에는 이력 없는 발송이 남는다",
		],
		aria: "발송과 이력을 한 흐름에 묶은 경우와 이벤트로 끊은 경우를 나란히 비교하는 애니메이션. 두 레인 모두 워커가 외부 API로 발송하고 이력 저장소에 결과를 남긴다. 묶은 쪽은 같은 흐름 안에서 이력을 쓰고 성공을 확인한 뒤 발송을 마치므로, 이력 저장소가 멈추자 워커가 이력 쓰기를 기다리며 발송도 멈추고, 저장소가 돌아오면 다시 나간다. 발송 수와 이력 수는 내내 같다. 끊은 쪽은 결과를 이벤트로 발행할 뿐 저장의 성공을 기다리지 않아서, 저장소가 멈춘 동안에도 발송이 계속 나간다. 실패한 이벤트는 발송 흐름 밖에서 재시도되고, 저장소가 돌아오기 전에 재시도마저 실패한 이벤트는 사라진다. 그 결과 발송은 됐는데 이력이 없는 구간이 남아 이력 수가 발송 수보다 적다.",
	},
	en: {
		lanes: ["Tied together", "Cut apart"],
		subs: ["confirms the write, then finishes", "publishes an event, does not wait"],
		worker: "Worker",
		api: "External API",
		store: "History store",
		up: "up",
		down: "down",
		blocked: "blocked",
		retrying: (n: number) => `retrying ${n}`,
		noHistory: "no history",
		counter: (sent: number, hist: number) => `sent ${sent} · history ${hist}`,
		captions: [
			"① Both lanes send and record history",
			"② The store stops, and the tied lane stops sending",
			"③ The cut lane keeps sending and retries aside",
			"④ Events whose retries also fail are lost",
			"⑤ The store recovers, and the tied lane resumes",
			"⑥ The cut lane is left with sends lacking history",
		],
		aria: "Animation comparing sending and history tied into one flow against the two cut apart by events. In both lanes a worker sends through the external API and records the result in a history store. The tied lane writes history within the same flow and finishes the send only after the write is confirmed, so when the history store goes down the worker waits on the write and sending stops too, then resumes when the store comes back. The send count and the history count stay equal throughout. The cut lane only publishes the result as an event and does not wait for storage to succeed, so sends keep going out while the store is down. Failed events are retried outside the send flow, and events whose retries also fail before the store returns are lost. What remains is a stretch of sends with no history, leaving the history count below the send count.",
	},
} as const;
type Lang = keyof typeof LABELS;

type Pt = { x: number; y: number };
type Tone = "neutral" | "amber" | "red" | "green";

function tone(c: Colors, t: Tone) {
	if (t === "amber") return { fill: c.amberFill, color: c.amber };
	if (t === "red") return { fill: c.redFill, color: c.red };
	if (t === "green") return { fill: c.greenFill, color: c.green };
	return { fill: c.boxFill, color: c.sub };
}

function box(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, c: Colors, stroke: string) {
	ctx.beginPath();
	ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 8);
	ctx.fillStyle = c.boxFill;
	ctx.fill();
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

function text(
	ctx: CanvasRenderingContext2D,
	s: string,
	x: number,
	y: number,
	color: string,
	font: string,
	align: CanvasTextAlign = "center",
) {
	ctx.fillStyle = color;
	ctx.font = font;
	ctx.textAlign = align;
	ctx.textBaseline = "middle";
	ctx.fillText(s, x, y);
}

// drawBadge와 같은 모양이되, 캔버스 가장자리를 넘지 않게 가운데를 안쪽으로 당긴다.
function chip(
	ctx: CanvasRenderingContext2D,
	cx: number,
	cy: number,
	s: string,
	c: Colors,
	t: Tone,
	alpha: number,
	minX: number,
	maxX: number,
) {
	if (alpha <= 0) return;
	const { fill, color } = tone(c, t);
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.font = `600 10.5px ${FONT}`;
	const bw = ctx.measureText(s).width + 14;
	const x = Math.min(Math.max(cx, minX + bw / 2), maxX - bw / 2);
	ctx.beginPath();
	ctx.roundRect(x - bw / 2, cy - 9, bw, 18, 9);
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.strokeStyle = color;
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.fillStyle = color;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(s, x, cy + 0.5);
	ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, p: Pt, r: number, color: string) {
	ctx.beginPath();
	ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
	ctx.fillStyle = color;
	ctx.fill();
}

function cross(ctx: CanvasRenderingContext2D, p: Pt, r: number, color: string, alpha: number) {
	if (alpha <= 0) return;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.strokeStyle = color;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.moveTo(p.x - r, p.y - r);
	ctx.lineTo(p.x + r, p.y + r);
	ctx.moveTo(p.x + r, p.y - r);
	ctx.lineTo(p.x - r, p.y + r);
	ctx.stroke();
	ctx.restore();
}

const along = (a: Pt, b: Pt, q: number): Pt => ({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q) });

// 구간 [t0, t1) 동안 a에서 b로 움직이는 점.
function travel(ctx: CanvasRenderingContext2D, t: number, t0: number, t1: number, a: Pt, b: Pt, color: string) {
	if (t < t0 || t >= t1) return;
	dot(ctx, along(a, b, ease((t - t0) / (t1 - t0))), 4.5, color);
}

type Cell = "ok" | "retry" | "lost" | "pending";

// 발송 한 건 = 칸 하나. 이력이 남았는지를 색으로 보인다.
function cell(ctx: CanvasRenderingContext2D, x: number, y: number, state: Cell, c: Colors, alpha: number) {
	const s = 9;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.beginPath();
	ctx.roundRect(x, y - s / 2, s, s, 2);
	if (state === "ok" || state === "retry") {
		ctx.fillStyle = state === "ok" ? c.green : c.amber;
		ctx.fill();
	} else {
		ctx.strokeStyle = state === "lost" ? c.red : c.line;
		ctx.lineWidth = 1.2;
		ctx.stroke();
		if (state === "lost") {
			ctx.beginPath();
			ctx.moveTo(x + 1.5, y + s / 2 - 1.5);
			ctx.lineTo(x + s - 1.5, y - s / 2 + 1.5);
			ctx.stroke();
		}
	}
	ctx.restore();
}

function caption(ctx: CanvasRenderingContext2D, s: string, w: number, y: number, c: Colors) {
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillStyle = c.text;
	ctx.font = `500 12px ${FONT}`;
	if (ctx.measureText(s).width > w - 16) ctx.font = `500 11px ${FONT}`;
	ctx.fillText(s, w / 2, y);
}

function makeScene(lang: Lang) {
	const L = LABELS[lang];
	return (ctx: CanvasRenderingContext2D, w: number, t: number, dark: boolean) => {
		const c = palette(dark);
		const m = 10;
		const inner = w - m * 2;
		const ww = Math.min(130, Math.max(84, inner * 0.26));
		const rw = Math.min(160, Math.max(98, inner * 0.3));
		const wx = m + ww / 2;
		const rx = w - m - rw / 2;
		const from = wx + ww / 2 + 4;
		const to = rx - rw / 2 - 4;
		const step = UNTIL.findIndex((u) => t < u);
		const down = isDown(t);
		const fade = (at: number, dur = 250) => clamp01((t - at) / dur);

		for (let lane = 0; lane < 2; lane += 1) {
			const tied = lane === 0;
			const y0 = tied ? 4 : 150;
			const apiY = y0 + 48;
			const storeY = y0 + 94;
			const wy = y0 + 71;
			const apiA = { x: from, y: wy - 9 };
			const apiB = { x: to, y: apiY };
			const stA = { x: from, y: wy + 9 };
			const stB = { x: to, y: storeY };
			const retryPos = { x: lerp(from, to, 0.58), y: storeY + 22 };
			const starts = tied ? TIED.map((j) => j.start) : CUT.map((j) => j.start);

			// 카운터: 묶은 쪽은 이력이 확인된 작업만 발송으로 끝난다.
			const blocked = tied && TIED.some((j) => j.blocked && t >= j.arrive && t < j.done);
			const sent = tied ? TIED.filter((j) => j.done <= t).length : CUT.filter((j) => j.publish <= t).length;
			const hist = tied ? sent : CUT.filter((j) => j.stored !== null && j.stored <= t).length;
			const lost = tied ? 0 : CUT.filter((j) => j.lostAt !== null && j.lostAt <= t).length;
			const retrying = tied
				? 0
				: CUT.filter((j) => j.failed && t >= j.arrive && t < (j.retryAt ?? j.lostAt ?? 0)).length;

			// 레인 제목, 설명, 카운터
			text(ctx, L.lanes[lane], m, y0 + 10, c.text, `600 12.5px ${FONT}`, "left");
			chip(ctx, w - m, y0 + 10, L.counter(sent, hist), c, blocked ? "amber" : lost > 0 ? "red" : "neutral", 1, m, w - m);
			ctx.font = `400 10.5px ${FONT}`;
			const subFont = ctx.measureText(L.subs[lane]).width > to - m ? `400 10px ${FONT}` : `400 10.5px ${FONT}`;
			text(ctx, L.subs[lane], m, y0 + 27, c.sub, subFont, "left");

			// 연결선. 끊은 쪽의 이력 경로는 기다리지 않는 발행이라 점선으로 그린다.
			ctx.save();
			ctx.strokeStyle = c.line;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(apiA.x, apiA.y);
			ctx.lineTo(apiB.x, apiB.y);
			ctx.stroke();
			if (!tied) ctx.setLineDash([4, 4]);
			ctx.beginPath();
			ctx.moveTo(stA.x, stA.y);
			ctx.lineTo(stB.x, stB.y);
			ctx.stroke();
			ctx.restore();

			// 상자
			box(ctx, wx, wy, ww, 46, c, blocked ? c.amber : c.boxStroke);
			if (blocked) {
				text(ctx, L.worker, wx, wy - 8, c.text, `600 13px ${FONT}`);
				text(ctx, L.blocked, wx, wy + 10, c.amber, `600 10.5px ${FONT}`);
			} else {
				text(ctx, L.worker, wx, wy, c.text, `600 13px ${FONT}`);
			}
			const apiHit = starts.some((s) => t >= s + API_END && t < s + API_END + 220);
			box(ctx, rx, apiY, rw, 34, c, apiHit ? c.blue : c.boxStroke);
			text(ctx, L.api, rx, apiY, c.text, `600 12.5px ${FONT}`);
			box(ctx, rx, storeY, rw, 34, c, down ? c.red : c.boxStroke);
			text(ctx, L.store, rx, storeY - 7, c.text, `600 12.5px ${FONT}`);
			text(ctx, down ? L.down : L.up, rx, storeY + 9, down ? c.red : c.sub, `${down ? 600 : 400} 10.5px ${FONT}`);

			// 움직이는 점: 파랑은 외부 API로 가는 발송, 초록은 이력 쪽으로 가는 기록이다.
			if (tied) {
				for (const j of TIED) {
					travel(ctx, t, j.start, j.start + API_END, apiA, apiB, c.blue);
					travel(ctx, t, j.start + PUBLISH, j.arrive, stA, stB, c.green);
					if (j.blocked && t >= j.arrive && t < j.done) {
						// 저장소 앞에서 쓰기가 확인되기를 기다린다.
						const r = t < UP ? 4.5 + Math.sin(t / 140) * 1.2 : 4.5;
						dot(ctx, stB, r, t < UP ? c.amber : c.green);
					}
				}
			} else {
				for (const j of CUT) {
					travel(ctx, t, j.start, j.start + API_END, apiA, apiB, c.blue);
					travel(ctx, t, j.start + PUBLISH, j.arrive, stA, stB, c.green);
					if (j.failed) cross(ctx, { x: stB.x - 2, y: stB.y }, 5, c.red, t >= j.arrive ? 1 - fade(j.arrive, 450) : 0);
					if (j.retryAt !== null) travel(ctx, t, j.retryAt, j.retryAt + 300, retryPos, stB, c.green);
					if (j.lostAt !== null && t >= j.lostAt) cross(ctx, { x: retryPos.x, y: retryPos.y }, 6, c.red, 1 - fade(j.lostAt + 150, 450));
				}
				if (retrying > 0) chip(ctx, retryPos.x, retryPos.y, L.retrying(retrying), c, "amber", 1, from, to);
			}

			// 장부: 발송이 끝날 때마다 칸이 하나씩 붙는다.
			const ly = y0 + 134;
			const cells: { at: number; state: Cell }[] = tied
				? TIED.filter((j) => j.done <= t).map((j) => ({ at: j.done, state: "ok" as Cell }))
				: CUT.filter((j) => j.publish <= t).map((j) => {
						let state: Cell = "pending";
						if (j.stored !== null && j.stored <= t) state = "ok";
						else if (j.lostAt !== null && j.lostAt <= t) state = "lost";
						else if (j.failed && j.arrive <= t) state = "retry";
						return { at: j.publish, state };
					});
			cells.forEach((cl, i) => cell(ctx, m + i * 12, ly, cl.state, c, fade(cl.at, 200)));
			if (lost > 0) {
				ctx.font = `500 10.5px ${FONT}`;
				const lw = ctx.measureText(L.noHistory).width;
				const lx = w - m - lw;
				cell(ctx, lx - 15, ly, "lost", c, 1);
				text(ctx, L.noHistory, lx, ly, c.red, `500 10.5px ${FONT}`, "left");
			}
		}

		caption(ctx, L.captions[step], w, HEIGHT - 12, c);
	};
}

// 언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = { ko: makeScene("ko"), en: makeScene("en") };

export default function CoupledHistoryDemo({ lang = "ko" }: { lang?: Lang }) {
	const { containerRef, canvasRef } = useCanvasScene(HEIGHT, CYCLE, SCENES[lang]);
	return (
		<div ref={containerRef} style={{ margin: "1.5rem 0" }}>
			<canvas ref={canvasRef} role="img" aria-label={LABELS[lang].aria} style={{ display: "block", width: "100%" }} />
		</div>
	);
}

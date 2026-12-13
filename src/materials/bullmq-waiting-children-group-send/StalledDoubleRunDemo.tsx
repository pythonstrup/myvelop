import { type Colors, clamp01, drawBadge, ease, FONT, lerp, palette, useCanvasScene } from "@/materials/shared";

// 멈춘 워커의 이중 실행. 워커 A가 발송 마커를 확인한 뒤 이벤트 루프가 막혀 잠금을 갱신하지 못하고,
// 잠금이 풀려 stalled로 판정된 같은 group.send를 워커 B가 가져가 트리거한다. 깨어난 A도 그대로 트리거하지만
// 가정한 발송 API가 이미 트리거된 그룹을 다시 트리거하지 않아 그룹은 한 번 나간다.
// 패널과 메시지 모양은 GroupRaceDemos의 ResendGuardDemo에 맞춘다.
const HEIGHT = 320;
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

type Lang = "ko" | "en";
type NodeBox = { cx: number; cy: number; hw: number; hh: number };
type Actor = "a" | "b" | "r" | "s";
type Msg = {
	act: number;
	/** 장면 안에서 출발하고 도착하는 시점(0~1). */
	r0: number;
	r1: number;
	from: Actor;
	to: Actor;
	label: string;
	c: "blue" | "amber" | "green" | "sub";
	/** 도착 지점에서 X로 사라진다(두 번째 트리거가 받아들여지지 않는다). */
	absorb?: boolean;
};

const STEPS = [
	{
		until: 7000,
		caption: {
			ko: ["① 워커 A가 group.send를 가져가 잠금을 건다", "잠금은 30초이고, 그 절반마다 갱신한다"],
			en: ["① Worker A takes group.send and locks it", "the lock lasts 30s, renewed every half of that"],
		},
	},
	{
		until: 14000,
		caption: {
			ko: ["② A가 먼저 발송 마커를 확인한다", "(nil): 아직 아무도 트리거하지 않았다"],
			en: ["② A checks the send marker first", "(nil): no one has triggered yet"],
		},
	},
	{
		until: 22000,
		caption: {
			ko: ["③ A의 이벤트 루프가 막혀 잠금을 갱신하지 못한다", "A는 살아 있지만 잠금은 줄어들기만 한다"],
			en: ["③ A's event loop blocks and can't renew the lock", "A is still alive, but the lock only runs down"],
		},
	},
	{
		until: 32000,
		caption: {
			ko: ["④ 잠금이 풀리고 점검에서 stalled로 판정된다", "job은 대기로 돌아가고 워커 B가 가져간다"],
			en: ["④ The lock lapses and the check marks it stalled", "the job goes back to wait, and worker B takes it"],
		},
	},
	{
		until: 43500,
		caption: {
			ko: ["⑤ B도 마커가 없는 것을 보고 트리거한다", "발송 API가 받고, B가 발송 마커를 남긴다"],
			en: ["⑤ B also finds no marker and triggers", "the API accepts it, and B writes the send marker"],
		},
	},
	{
		until: 52500,
		caption: {
			ko: ["⑥ 깨어난 A는 다시 확인하지 않고 트리거한다", "가정한 API의 성질 덕에 그룹은 한 번만 나간다"],
			en: ["⑥ A wakes and triggers without checking again", "thanks to the assumed API, the group goes out once"],
		},
	},
] as const;
const CYCLE = STEPS[STEPS.length - 1].until;
const START = STEPS.map((_, i) => (i === 0 ? 0 : STEPS[i - 1].until));
const at = (act: number, r: number) => START[act] + (STEPS[act].until - START[act]) * r;

const LABELS = {
	ko: {
		worker: ["워커 A", "워커 B"],
		aSub: ["job 가져감", "마커 확인", "이벤트 루프 막힘", "아직 막혀 있음", "아직 막혀 있음", "깨어나 트리거"],
		bSub: ["대기", "대기", "대기", "job 가져감", "확인 후 트리거", "처리 끝"],
		redis: "Redis · 잠금과 발송 마커",
		api: "발송 API",
		count: "10,000건",
		check: "stalledInterval 점검",
		stalled: "stalled 판정",
		once: "다시 트리거 안 됨",
		aria: "워커 A가 group.send를 가져가 잠금을 걸고 발송 마커가 없는 것을 확인한 뒤 이벤트 루프가 막혀 잠금을 갱신하지 못한다. 잠금은 30초이고 그 절반마다 갱신하지만, A가 막힌 동안에는 갱신되지 않아 풀린다. 점검에서 stalled로 판정된 job은 대기로 돌아가 워커 B가 가져가고, B도 마커가 없는 것을 보고 발송을 트리거한 뒤 마커를 남긴다. 깨어난 A는 다시 확인하지 않고 트리거하지만, 가정한 발송 API는 이미 트리거된 그룹을 다시 트리거하지 않아 그룹은 한 번만 나간다. 이 과정을 여섯 장면으로 반복 재생하는 애니메이션.",
	},
	en: {
		worker: ["worker A", "worker B"],
		aSub: ["takes the job", "checks marker", "loop blocked", "still blocked", "still blocked", "wakes, triggers"],
		bSub: ["idle", "idle", "idle", "takes the job", "check, trigger", "finished"],
		redis: "Redis · lock and send marker",
		api: "sending API",
		count: "10,000",
		check: "stalledInterval check",
		stalled: "marked stalled",
		once: "not re-triggered",
		aria: "Worker A takes group.send, locks it, and finds no send marker, then its event loop blocks and it cannot renew the lock. The lock lasts 30 seconds and is renewed every half of that, but while A is blocked it is not renewed and lapses. The check marks the job stalled, it goes back to wait, and worker B takes it; B also finds no marker, triggers the send, and writes the marker. A wakes and triggers without checking again, but the assumed sending API does not re-trigger a group that was already triggered, so the group goes out once. A looping animation of these six scenes.",
	},
} as const;

const MSGS: readonly Msg[] = [
	{ act: 0, r0: 0.2, r1: 0.5, from: "r", to: "a", label: "group.send", c: "blue" },
	{ act: 1, r0: 0.15, r1: 0.4, from: "a", to: "r", label: "GET done", c: "blue" },
	{ act: 1, r0: 0.47, r1: 0.72, from: "r", to: "a", label: "(nil)", c: "sub" },
	{ act: 3, r0: 0.55, r1: 0.8, from: "r", to: "b", label: "group.send", c: "amber" },
	{ act: 4, r0: 0.04, r1: 0.18, from: "b", to: "r", label: "GET done", c: "amber" },
	{ act: 4, r0: 0.21, r1: 0.33, from: "r", to: "b", label: "(nil)", c: "sub" },
	{ act: 4, r0: 0.38, r1: 0.54, from: "b", to: "s", label: "sendGroup", c: "amber" },
	{ act: 4, r0: 0.57, r1: 0.69, from: "s", to: "b", label: "200 OK", c: "green" },
	{ act: 4, r0: 0.74, r1: 0.9, from: "b", to: "r", label: "SET done NX", c: "amber" },
	{ act: 5, r0: 0.15, r1: 0.5, from: "a", to: "s", label: "sendGroup", c: "blue", absorb: true },
];

// 잠금의 수명. 애니메이션에서는 LOCK_MS가 lockDuration(30초)에 해당하고, 그 절반마다 갱신한다.
const LOCK_MS = 10000;
const RENEW_MS = LOCK_MS / 2;
const A_LOCKED = at(0, 0.5);
const A_BLOCKED = at(2, 0);
const A_LAST_RENEW = A_LOCKED + Math.floor((A_BLOCKED - A_LOCKED) / RENEW_MS) * RENEW_MS;
// 마지막 갱신에서 lockDuration이 지나면 풀린다. ④ 초반에 닿도록 맞췄다.
const A_EXPIRED = A_LAST_RENEW + LOCK_MS;
const B_LOCKED = at(3, 0.8);
const B_DONE = at(4, 0.96);
const SENT_AT = at(4, 0.54);
const MARKED_AT = at(4, 0.9);

function lockAt(t: number): { who: "A" | "B"; ttl: number } | null {
	const renewing = (since: number) => 1 - ((t - since) % RENEW_MS) / LOCK_MS;
	if (t < A_LOCKED) return null;
	if (t < A_BLOCKED) return { who: "A", ttl: renewing(A_LOCKED) };
	if (t < A_EXPIRED) return { who: "A", ttl: 1 - (t - A_LAST_RENEW) / LOCK_MS };
	if (t < B_LOCKED) return null;
	if (t < B_DONE) return { who: "B", ttl: renewing(B_LOCKED) };
	return null;
}

function edge(a: NodeBox, b: NodeBox, pad: number) {
	const dx = b.cx - a.cx || 1e-9;
	const dy = b.cy - a.cy || 1e-9;
	const s = Math.min(a.hw / Math.abs(dx), a.hh / Math.abs(dy));
	const k = s + pad / Math.hypot(dx, dy);
	return { x: a.cx + dx * k, y: a.cy + dy * k };
}

function drawPanelBox(ctx: CanvasRenderingContext2D, box: NodeBox, title: string, c: Colors, dark: boolean) {
	ctx.beginPath();
	ctx.roundRect(box.cx - box.hw, box.cy - box.hh, box.hw * 2, box.hh * 2, 10);
	ctx.fillStyle = dark ? "rgba(255,255,255,0.03)" : "#fcfcfd";
	ctx.fill();
	ctx.strokeStyle = c.boxStroke;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.font = `700 11px ${FONT}`;
	ctx.fillStyle = c.sub;
	ctx.fillText(title, box.cx - box.hw + 10, box.cy - box.hh + 13);
}

function drawWorkerBox(
	ctx: CanvasRenderingContext2D,
	box: NodeBox,
	title: string,
	sub: string,
	color: string,
	c: Colors,
	blocked: boolean,
) {
	ctx.save();
	ctx.beginPath();
	ctx.roundRect(box.cx - box.hw, box.cy - box.hh, box.hw * 2, box.hh * 2, 9);
	ctx.fillStyle = c.boxFill;
	ctx.fill();
	// 막힌 워커는 점선 테두리로 흐리게 그린다. 죽은 것이 아니라 멈춘 것이다.
	if (blocked) {
		ctx.setLineDash([4, 3]);
		ctx.globalAlpha = 0.6;
	}
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.restore();
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillStyle = c.text;
	ctx.font = `700 12.5px ${FONT}`;
	ctx.fillText(title, box.cx, box.cy - 9);
	ctx.fillStyle = blocked ? c.red : c.sub;
	ctx.font = `${blocked ? 600 : 400} 10.5px ${FONT}`;
	ctx.fillText(sub, box.cx, box.cy + 9);
}

function drawChipAt(
	ctx: CanvasRenderingContext2D,
	xRight: number,
	y: number,
	label: string,
	fill: string,
	color: string,
) {
	ctx.font = `600 9.5px ${FONT}`;
	const cw = ctx.measureText(label).width + 10;
	ctx.beginPath();
	ctx.roundRect(xRight - cw, y - 8, cw, 16, 8);
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.strokeStyle = color;
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.fillStyle = color;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(label, xRight - cw / 2, y + 0.5);
}

function drawXMark(ctx: CanvasRenderingContext2D, x: number, y: number, c: Colors, alpha: number) {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.strokeStyle = c.red;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.moveTo(x - 5, y - 5);
	ctx.lineTo(x + 5, y + 5);
	ctx.moveTo(x + 5, y - 5);
	ctx.lineTo(x - 5, y + 5);
	ctx.stroke();
	ctx.restore();
}

function drawMsgs(
	ctx: CanvasRenderingContext2D,
	boxes: Record<Actor, NodeBox>,
	act: number,
	r: number,
	c: Colors,
	dark: boolean,
) {
	for (const m of MSGS) {
		if (m.act !== act) continue;
		const q = clamp01((r - m.r0) / (m.r1 - m.r0));
		if (q <= 0) continue;
		const a = edge(boxes[m.from], boxes[m.to], 6);
		const b = edge(boxes[m.to], boxes[m.from], 6);
		const color = m.c === "sub" ? c.sub : c[m.c];
		if (q < 1) {
			ctx.save();
			ctx.globalAlpha = 0.35;
			ctx.strokeStyle = color;
			ctx.setLineDash([3, 4]);
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
			ctx.restore();

			const x = lerp(a.x, b.x, ease(q));
			const y = lerp(a.y, b.y, ease(q));
			ctx.font = `600 10px ${MONO}`;
			const pw = ctx.measureText(m.label).width + 12;
			ctx.beginPath();
			ctx.roundRect(x - pw / 2, y - 9, pw, 18, 9);
			ctx.fillStyle = dark ? "rgba(20,24,30,0.92)" : "rgba(255,255,255,0.95)";
			ctx.fill();
			ctx.strokeStyle = color;
			ctx.lineWidth = 1.2;
			ctx.stroke();
			ctx.fillStyle = color;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(m.label, x, y + 0.5);
		} else if (m.absorb === true) {
			drawXMark(ctx, b.x, b.y, c, 1 - clamp01((r - m.r1) / 0.15));
		}
	}
}

/** Redis 패널의 key = value 행. 값이 없으면 흐리게 쓴다. */
function drawRedisRow(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	key: string,
	value: string,
	empty: boolean,
	c: Colors,
) {
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.font = `600 10.5px ${MONO}`;
	ctx.fillStyle = c.green;
	ctx.fillText(key, x, y);
	const kw = ctx.measureText(key).width;
	ctx.font = `400 10.5px ${MONO}`;
	ctx.fillStyle = empty ? c.sub : c.text;
	ctx.fillText(`= ${value}`, x + kw + 12, y);
}

/** 잠금 행 아래의 수명 막대. 가운데 눈금이 갱신 시점(절반)이다. */
function drawLockBar(
	ctx: CanvasRenderingContext2D,
	x0: number,
	x1: number,
	y: number,
	lock: { who: "A" | "B"; ttl: number } | null,
	c: Colors,
) {
	ctx.beginPath();
	ctx.roundRect(x0, y, x1 - x0, 4, 2);
	ctx.fillStyle = c.line;
	ctx.fill();
	if (lock !== null) {
		ctx.beginPath();
		ctx.roundRect(x0, y, (x1 - x0) * clamp01(lock.ttl), 4, 2);
		ctx.fillStyle = lock.who === "A" ? c.blue : c.amber;
		ctx.fill();
	}
	ctx.strokeStyle = c.sub;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo((x0 + x1) / 2, y - 2);
	ctx.lineTo((x0 + x1) / 2, y + 6);
	ctx.stroke();
}

/** 그룹 카드 하나를 그린다(발송 API 패널 내부). */
function drawGroupCard(ctx: CanvasRenderingContext2D, box: NodeBox, sub: string, sent: boolean, c: Colors) {
	const gy = box.cy - box.hh + 44;
	ctx.beginPath();
	ctx.roundRect(box.cx - box.hw + 8, gy - 20, box.hw * 2 - 16, 46, 8);
	ctx.fillStyle = c.boxFill;
	ctx.fill();
	ctx.strokeStyle = sent ? c.green : c.boxStroke;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.font = `700 11.5px ${MONO}`;
	ctx.fillStyle = c.text;
	ctx.fillText("G-1", box.cx - box.hw + 18, gy - 6);
	ctx.font = `400 10px ${FONT}`;
	ctx.fillStyle = c.sub;
	ctx.fillText(sub, box.cx - box.hw + 18, gy + 11);
	drawChipAt(
		ctx,
		box.cx + box.hw - 16,
		gy + 8,
		sent ? "SENDING" : "PENDING",
		sent ? c.greenFill : c.boxFill,
		sent ? c.green : c.sub,
	);
}

function drawCaptions(ctx: CanvasRenderingContext2D, w: number, lines: readonly [string, string], c: Colors) {
	const compact = w < 560;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.font = `600 ${compact ? 11 : 12.5}px ${FONT}`;
	ctx.fillStyle = c.text;
	ctx.fillText(lines[0], w / 2, HEIGHT - 34);
	ctx.font = `400 ${compact ? 10.5 : 11.5}px ${FONT}`;
	ctx.fillStyle = c.sub;
	ctx.fillText(lines[1], w / 2, HEIGHT - 16);
}

function makeScene(lang: Lang) {
	const L = LABELS[lang];
	return (ctx: CanvasRenderingContext2D, w: number, t: number, dark: boolean) => {
		const c = palette(dark);
		// 왼쪽에 워커 둘, 오른쪽에 Redis와 발송 API를 위아래로 둔다. 넓은 화면에서는 가운데로 모은다.
		const workerW = Math.min(140, w * 0.26);
		const panelW = Math.min(220, w * 0.4);
		const gapX = Math.min(200, w - 20 - workerW - panelW);
		const left = (w - workerW - gapX - panelW) / 2;
		const wx = left + workerW / 2;
		const px = left + workerW + gapX + panelW / 2;
		const B: Record<Actor, NodeBox> = {
			a: { cx: wx, cy: 78, hw: workerW / 2, hh: 28 },
			b: { cx: wx, cy: 206, hw: workerW / 2, hh: 28 },
			r: { cx: px, cy: 74, hw: panelW / 2, hh: 42 },
			s: { cx: px, cy: 204, hw: panelW / 2, hh: 56 },
		};
		const act = STEPS.findIndex((s) => t < s.until);
		const r = (t - START[act]) / (STEPS[act].until - START[act]);

		// Redis: 잠금과 그 수명, 발송 마커
		drawPanelBox(ctx, B.r, w < 600 ? "Redis" : L.redis, c, dark);
		const rx0 = B.r.cx - B.r.hw + 10;
		const rx1 = B.r.cx + B.r.hw - 10;
		const rTop = B.r.cy - B.r.hh;
		const lock = lockAt(t);
		drawRedisRow(ctx, rx0, rTop + 34, "lock", lock === null ? "(nil)" : lock.who, lock === null, c);
		drawLockBar(ctx, rx0, rx1, rTop + 44, lock, c);
		const marked = t >= MARKED_AT;
		drawRedisRow(ctx, rx0, rTop + 64, "done", marked ? "sent" : "(nil)", !marked, c);

		// 발송 API: 그룹 하나. 좁은 폭에서는 건수가 상태 칩과 겹쳐 생략한다.
		drawPanelBox(ctx, B.s, L.api, c, dark);
		drawGroupCard(ctx, B.s, panelW >= 160 ? L.count : "", t >= SENT_AT, c);

		drawWorkerBox(ctx, B.a, L.worker[0], L.aSub[act], c.blue, c, act >= 2 && act <= 4);
		// B는 ④에서 점검이 끝나고 job이 자기에게 오기 시작할 때부터 움직인다.
		const bActive = act > 3 || (act === 3 && r >= 0.55);
		drawWorkerBox(ctx, B.b, L.worker[1], L.bSub[bActive ? act : 0], bActive ? c.amber : c.boxStroke, c, false);

		// ④ 잠금이 풀린 뒤의 점검과 stalled 판정
		if (act === 3 && r >= 0.25) {
			const judged = r >= 0.42;
			drawBadge(
				ctx,
				B.r.cx,
				B.r.cy - B.r.hh - 16,
				judged ? L.stalled : L.check,
				judged ? c.redFill : c.boxFill,
				judged ? c.red : c.sub,
				clamp01((r - 0.25) / 0.08),
			);
		}
		// ⑥ 두 번째 트리거는 받아들여지지 않는다
		if (act === 5 && r >= 0.55) {
			drawBadge(ctx, B.s.cx, B.s.cy + 34, L.once, c.greenFill, c.green, clamp01((r - 0.55) / 0.1));
		}

		drawMsgs(ctx, B, act, r, c, dark);
		drawCaptions(ctx, w, STEPS[act].caption[lang], c);
	};
}

// 언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = { ko: makeScene("ko"), en: makeScene("en") };

export default function StalledDoubleRunDemo({ lang = "ko" }: { lang?: Lang }) {
	const { containerRef, canvasRef } = useCanvasScene(HEIGHT, CYCLE, SCENES[lang]);
	return (
		<div ref={containerRef} style={{ margin: "1.5rem 0" }}>
			<canvas ref={canvasRef} role="img" aria-label={LABELS[lang].aria} style={{ display: "block", width: "100%" }} />
		</div>
	);
}

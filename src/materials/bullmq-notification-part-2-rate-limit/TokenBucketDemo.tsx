import { type Colors, clamp01, drawBadge, FONT, lerp, palette, useCanvasScene } from "@/materials/shared";

// 토큰 버킷 두 설정을 나란히 돌리는 결정적 애니메이션.
// A는 1초에 20개씩 채우고 버킷이 0, B는 1초에 18개씩 채우고 버킷이 10이다.
// 쉬는 동안 B의 버킷만 10개까지 차고, A의 토큰은 모아 둘 자리가 없어 넘친다.
// 요청이 몰리면 A는 1초에 20건씩, B는 버킷의 10건을 바로 보낸 뒤 1초에 18건씩 보낸다.
// 레인마다 외부 API가 지난 5초 동안 받은 건수를 한도 100과 견준다.
// 건수는 정수 ms로 세어, 경계에서 부동소수 오차로 101 같은 값이 나오지 않게 한다.
const HEIGHT = 264;
const LIMIT = 100;
const WINDOW = 5000; // 외부 API가 세는 5초(시뮬레이션 ms)
const IDLE = 1200; // 쉬는 구간의 시뮬레이션 길이
const FLY = 300; // 보낸 건이 외부 API에 닿기까지
const DROP = 200; // 토큰이 떨어져 버킷에 닿기까지
const SPILL = 300; // 넘친 토큰이 사라지기까지
const BURST_GAP = 25; // 모아 둔 토큰을 바로 보낼 때의 간격

// 실제 시각(ms). 쉬는 구간은 느리게 돌리고, 몰린 뒤 10초는 실제 속도로 돌린다.
// 처음 5초와 그다음 5초가 끝나는 순간에는 화면을 멈춰 둔다.
const T_RUN = 3200;
const T_HOLD1 = T_RUN + WINDOW + FLY;
const T_RUN2 = T_HOLD1 + 1500;
const T_HOLD2 = T_RUN2 + WINDOW;
const CYCLE = T_HOLD2 + 4000;

const STEPS = [
	{ until: T_RUN, caption: { ko: "① 쉬는 동안 B의 버킷에만 토큰이 찬다", en: "① While idle, only B's bucket fills up" } },
	{ until: 5600, caption: { ko: "② 요청이 몰리자 B는 10건을 바로 보낸다", en: "② When requests pile up, B sends 10 at once" } },
	{ until: T_HOLD1, caption: { ko: "③ A는 1초에 20건, B는 18건씩 보낸다", en: "③ A then sends 20 a second, B sends 18" } },
	{ until: T_RUN2, caption: { ko: "④ 처음 5초에는 둘 다 한도인 100건을 보낸다", en: "④ In the first 5 seconds, both send exactly 100" } },
	{ until: T_HOLD2, caption: { ko: "⑤ 그다음 5초에 B는 90건만 보낸다", en: "⑤ In the next 5 seconds, B sends only 90" } },
	{ until: CYCLE, caption: { ko: "⑥ 버킷을 키운 만큼 평균을 깎아야 한다", en: "⑥ A bigger bucket means a lower average" } },
] as const;

const LABELS = {
	ko: {
		lanes: ["A · 1초에 20개, 버킷 0", "B · 1초에 18개, 버킷 10"],
		window: "지난 5초",
		limit: "한도 100",
		count: (n: number) => `${n}건`,
		tokens: (n: number) => `토큰 ${n}개`,
		first: (n: number) => `처음 5초 ${n}건`,
		next: (n: number) => `다음 5초 ${n}건`,
		track: ["처음 5초", "다음 5초"],
		aria: "토큰 버킷 두 설정을 나란히 놓고 반복 재생하는 애니메이션. A는 1초에 20개씩 채우고 버킷이 0이라, 쉬는 동안 찬 토큰이 모아 둘 자리가 없어 넘친다. B는 1초에 18개씩 채우고 버킷이 10이라, 쉬는 동안 토큰이 10개까지 찬다. 요청이 몰리면 A는 1초에 20건씩 보내 처음 5초에 100건, 그다음 5초에도 100건을 보낸다. B는 버킷의 10건을 바로 보내고 이후 1초에 18건씩 보내, 처음 5초에 100건, 그다음 5초에 90건을 보낸다. 레인마다 외부 API가 지난 5초 동안 받은 건수를 한도 100건과 견주어 보여 주고, 어느 쪽도 100건을 넘지 않는다. 버킷을 키운 만큼 평균을 깎아야 한다.",
	},
	en: {
		lanes: ["A · 20 per second, bucket 0", "B · 18 per second, bucket 10"],
		window: "last 5 seconds",
		limit: "limit 100",
		count: (n: number) => `${n}`,
		tokens: (n: number) => `tokens: ${n}`,
		first: (n: number) => `first 5s: ${n}`,
		next: (n: number) => `next 5s: ${n}`,
		track: ["first 5 seconds", "next 5 seconds"],
		aria: "Looping animation of two token bucket settings side by side. A refills 20 per second with a bucket of 0, so the tokens that arrive while idle have nowhere to go and spill over. B refills 18 per second with a bucket of 10, so its bucket fills to 10 tokens while idle. When requests pile up, A sends 20 a second: 100 in the first 5 seconds and 100 again in the next 5. B sends the 10 in its bucket right away, then 18 a second: 100 in the first 5 seconds and 90 in the next 5. Each lane compares what the external API received in the last 5 seconds with the limit of 100, and neither goes over. The bigger the bucket, the more the average has to come down.",
	},
} as const;
type Lang = keyof typeof LABELS;

type Lane = { rate: number; cap: number };
const LANES: readonly Lane[] = [
	{ rate: 20, cap: 0 },
	{ rate: 18, cap: 10 },
];
const LANE_TOP = [4, 102];
const TRACK_Y = 204;

// 몰린 뒤 x ms까지 새로 찬 토큰으로 보낸 건수. 분자가 정수라 경계에서 오차가 없다.
const refillBy = (rate: number, x: number) => (x <= 0 ? 0 : Math.floor((x * rate) / 1000));
// 몰린 뒤 x ms까지 버킷에 모아 둔 토큰으로 보낸 건수.
const burstBy = (cap: number, x: number) => (x <= 0 ? 0 : Math.min(cap, Math.floor(x / BURST_GAP)));

// 외부 API가 g ms 시점에 본 지난 5초 (g-5초, g]의 건수. amber는 모아 둔 토큰, blue는 새로 찬 토큰으로 보낸 것.
function windowCounts(lane: Lane, g: number) {
	const lo = g - WINDOW;
	return {
		amber: burstBy(lane.cap, g) - burstBy(lane.cap, lo),
		blue: refillBy(lane.rate, g) - refillBy(lane.rate, lo),
	};
}

function blockTotal(lane: Lane, from: number) {
	const { amber, blue } = windowCounts(lane, from + WINDOW);
	return amber + blue;
}

// 버킷에 남은 토큰. 쉬는 동안에는 채우는 속도대로 차고, 몰린 뒤에는 모아 둔 것을 바로 쓴다.
function stored(lane: Lane, s: number) {
	if (lane.cap === 0) return 0;
	if (s < 0) return Math.min(lane.cap, Math.max(0, Math.floor(((s + IDLE) * lane.rate) / 1000)));
	return lane.cap - burstBy(lane.cap, s);
}

// 실제 시각 t를 시뮬레이션 시각으로 바꾼다. s는 보내는 시각, g는 외부 API에 닿는 시각(정수 ms)이다.
// fade는 멈춘 구간에서 날아가던 점을 흐리게 지우는 값이다.
function clock(t: number) {
	if (t < T_RUN) {
		const s = lerp(-IDLE, 0, t / T_RUN);
		return { s, g: Math.round(s - FLY), fade: 1 };
	}
	if (t < T_HOLD1) {
		const s = t - T_RUN;
		return { s, g: Math.min(WINDOW, Math.round(s - FLY)), fade: 1 };
	}
	if (t < T_RUN2) return { s: WINDOW + FLY, g: WINDOW, fade: 1 - clamp01((t - T_HOLD1) / 400) };
	if (t < T_HOLD2) {
		const g = WINDOW + (t - T_RUN2);
		return { s: g + FLY, g: Math.min(2 * WINDOW, Math.round(g)), fade: clamp01((t - T_RUN2) / 300) };
	}
	return { s: 2 * WINDOW + FLY, g: 2 * WINDOW, fade: 1 - clamp01((t - T_HOLD2) / 400) };
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
	if (alpha <= 0) return;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.fillStyle = color;
	ctx.fill();
	ctx.restore();
}

// 왼쪽 끝을 기준으로 배지를 놓고 너비를 돌려준다.
function badgeLeft(ctx: CanvasRenderingContext2D, x: number, cy: number, label: string, fill: string, color: string, alpha: number) {
	ctx.save();
	ctx.font = `600 10.5px ${FONT}`;
	const w = ctx.measureText(label).width + 14;
	ctx.restore();
	drawBadge(ctx, x + w / 2, cy, label, fill, color, alpha);
	return w;
}

function drawBucket(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number, cap: number, c: Colors) {
	ctx.save();
	ctx.strokeStyle = c.sub;
	ctx.lineWidth = 1.5;
	ctx.lineJoin = "round";
	ctx.beginPath();
	if (cap > 0) {
		ctx.moveTo(bx, by);
		ctx.lineTo(bx, by + bh - 5);
		ctx.quadraticCurveTo(bx, by + bh, bx + 5, by + bh);
		ctx.lineTo(bx + bw - 5, by + bh);
		ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw, by + bh - 5);
		ctx.lineTo(bx + bw, by);
		ctx.fillStyle = c.boxFill;
		ctx.fill();
	} else {
		// 버킷 0: 모아 둘 깊이가 없는 납작한 받침
		ctx.moveTo(bx, by + bh - 4);
		ctx.lineTo(bx, by + bh);
		ctx.lineTo(bx + bw, by + bh);
		ctx.lineTo(bx + bw, by + bh - 4);
	}
	ctx.stroke();
	ctx.restore();
}

function makeScene(lang: Lang) {
	const L = LABELS[lang];
	return (ctx: CanvasRenderingContext2D, w: number, t: number, dark: boolean) => {
		const c = palette(dark);
		const { s, g, fade } = clock(t);

		const contentW = Math.min(w, 560);
		const ox = (w - contentW) / 2;
		const m = 8;
		const bw = 52;
		const bh = 26;
		const bx = ox + m + 8;
		const bcx = bx + bw / 2;
		const gx0 = bx + bw + 26;
		const gx1 = ox + contentW - m - 2;
		const gw = gx1 - gx0;
		const gh = 20;

		// 레인 사이 구분선
		ctx.save();
		ctx.strokeStyle = c.line;
		ctx.globalAlpha = 0.7;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(ox + m, LANE_TOP[1] - 6);
		ctx.lineTo(ox + contentW - m, LANE_TOP[1] - 6);
		ctx.stroke();
		ctx.restore();

		LANES.forEach((lane, i) => {
			const top = LANE_TOP[i];
			const by = top + 40;
			const gy = top + 42;
			const gcy = gy + gh / 2;
			const dripTop = by - 16;
			const slot = (k: number) => ({ x: bx + 7 + (k % 5) * 9.5, y: by + bh - 6 - Math.floor(k / 5) * 9 });
			// 넘치는 토큰이 앉는 높이와 몰린 뒤 토큰이 떨어져 곧바로 나가는 높이
			const rimY = lane.cap > 0 ? by - 3 : by + bh - 4;
			const sendY = lane.cap > 0 ? by + bh - 7 : by + bh - 4;

			// 레인 제목
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.font = `600 12px ${FONT}`;
			ctx.fillStyle = c.text;
			ctx.fillText(L.lanes[i], ox + m, top + 10);

			// 버킷과 모아 둔 토큰
			drawBucket(ctx, bx, by, bw, bh, lane.cap, c);
			const n = stored(lane, s);
			for (let k = 0; k < n; k += 1) {
				const p = slot(k);
				dot(ctx, p.x, p.y, 3.6, c.amber, 1);
			}
			ctx.textAlign = "center";
			ctx.font = `500 10.5px ${FONT}`;
			ctx.fillStyle = c.sub;
			ctx.fillText(L.tokens(n), bcx, by + bh + 12);

			// 지난 5초 게이지. 너비 전체가 한도 100이다.
			const { amber, blue } = windowCounts(lane, g);
			const total = amber + blue;
			const aw = (amber / LIMIT) * gw;
			const blw = (blue / LIMIT) * gw;
			const frontX = gx0 + aw + blw;

			ctx.textAlign = "left";
			ctx.font = `500 10.5px ${FONT}`;
			ctx.fillStyle = c.sub;
			ctx.fillText(L.window, gx0, top + 34);
			ctx.textAlign = "right";
			ctx.font = `600 10.5px ${FONT}`;
			ctx.fillStyle = c.red;
			ctx.fillText(L.limit, gx1, top + 34);

			ctx.save();
			ctx.beginPath();
			ctx.roundRect(gx0, gy, gw, gh, 5);
			ctx.fillStyle = c.boxFill;
			ctx.fill();
			ctx.clip();
			ctx.fillStyle = c.amberFill;
			ctx.fillRect(gx0, gy, aw, gh);
			ctx.fillStyle = c.amber;
			ctx.fillRect(gx0, gy + gh - 3, aw, 3);
			ctx.fillStyle = c.blueFill;
			ctx.fillRect(gx0 + aw, gy, blw, gh);
			ctx.fillStyle = c.blue;
			ctx.fillRect(gx0 + aw, gy + gh - 3, blw, 3);
			ctx.restore();
			ctx.beginPath();
			ctx.roundRect(gx0, gy, gw, gh, 5);
			ctx.strokeStyle = c.boxStroke;
			ctx.lineWidth = 1;
			ctx.stroke();

			// 그다음 5초에 B가 비워 두는 자리
			if (lane.cap > 0 && g > WINDOW) {
				const a = clamp01((g - WINDOW - 250) / 400);
				if (a > 0 && gx1 - frontX > 4) {
					ctx.save();
					ctx.globalAlpha = a;
					ctx.setLineDash([3, 3]);
					ctx.strokeStyle = c.amber;
					ctx.lineWidth = 1.5;
					ctx.beginPath();
					ctx.roundRect(frontX + 1.5, gy + 2, gx1 - frontX - 4, gh - 4, 3);
					ctx.stroke();
					ctx.restore();
				}
			}

			// 한도
			ctx.save();
			ctx.strokeStyle = c.red;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(gx1, gy - 4);
			ctx.lineTo(gx1, gy + gh + 4);
			ctx.stroke();
			ctx.restore();

			// 5초가 끝날 때마다 그 5초의 합을 남긴다.
			const a1 = t >= T_HOLD1 ? clamp01((t - T_HOLD1) / 300) : 0;
			const a2 = t >= T_HOLD2 ? clamp01((t - T_HOLD2) / 300) : 0;
			if (a1 > 0) {
				const w1 = badgeLeft(ctx, gx0, top + 80, L.first(blockTotal(lane, 0)), c.boxFill, c.sub, a1);
				if (a2 > 0) {
					const n2 = blockTotal(lane, WINDOW);
					const short = n2 < LIMIT;
					badgeLeft(ctx, gx0 + w1 + 6, top + 80, L.next(n2), short ? c.amberFill : c.boxFill, short ? c.amber : c.sub, a2);
				}
			}

			// 날아가는 토큰이 건수 글자를 지나가지 않도록 글자 자리를 비워 둔다.
			ctx.save();
			ctx.font = `600 12px ${FONT}`;
			const labelW = ctx.measureText(L.count(total)).width + 10;
			ctx.beginPath();
			ctx.rect(-1e4, -1e4, 2e4, 2e4);
			ctx.rect(gx0 + gw / 2 - labelW / 2, gcy - 9, labelW, 18);
			ctx.clip("evenodd");

			// 쉬는 동안 떨어지는 토큰. 자리가 있으면 버킷에 들고, 없으면 왼쪽으로 넘친다.
			const idleCount = Math.ceil((IDLE * lane.rate) / 1000);
			for (let k = 1; k <= idleCount; k += 1) {
				const T = -IDLE + (k * 1000) / lane.rate;
				if (T >= -0.5) break;
				const keep = k <= lane.cap;
				const target = keep ? slot(k - 1) : { x: bcx, y: rimY };
				if (T > s && T <= s + DROP) {
					const q = 1 - (T - s) / DROP;
					dot(ctx, target.x, lerp(dripTop, target.y, q), 3, c.blue, fade);
				} else if (!keep && T <= s && T > s - SPILL) {
					const q = (s - T) / SPILL;
					const fall = Math.max(0, (q - 0.7) / 0.3);
					dot(ctx, lerp(bcx, bx - 8, q), rimY + 14 * fall * fall, 3, c.blue, fade * (1 - q));
				}
			}

			// 몰린 뒤 새로 찬 토큰은 떨어지자마자 외부 API로 나간다.
			const kLo = Math.max(1, Math.floor(((s - FLY) * lane.rate) / 1000));
			const kHi = Math.ceil(((s + DROP) * lane.rate) / 1000);
			for (let k = kLo; k <= kHi; k += 1) {
				const T = (k * 1000) / lane.rate;
				if (T > s && T <= s + DROP) {
					const q = 1 - (T - s) / DROP;
					dot(ctx, bcx, lerp(dripTop, sendY, q), 3, c.blue, fade);
				} else if (T <= s && T > s - FLY) {
					const q = (s - T) / FLY;
					dot(ctx, lerp(bcx, frontX, q), lerp(sendY, gcy, q) - Math.sin(Math.PI * q) * 8, 3, c.blue, fade);
				}
			}

			// 모아 둔 토큰은 몰리자마자 한꺼번에 나간다.
			for (let j = 1; j <= lane.cap; j += 1) {
				const T = j * BURST_GAP;
				if (T <= s && T > s - FLY) {
					const q = (s - T) / FLY;
					const p = slot(lane.cap - j);
					dot(ctx, lerp(p.x, frontX, q), lerp(p.y, gcy, q) - Math.sin(Math.PI * q) * 8, 3.4, c.amber, fade);
				}
			}

			ctx.restore();

			// 건수는 날아가는 토큰보다 나중에 그려야 가려지지 않는다.
			ctx.save();
			ctx.globalAlpha = 1;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.font = `600 12px ${FONT}`;
			ctx.fillStyle = c.text;
			ctx.fillText(L.count(total), gx0 + gw / 2, gcy + 0.5);
			ctx.restore();
		});

		// 몰린 뒤의 10초. 처음 5초와 그다음 5초로 나눈다.
		const tx0 = ox + m;
		const tw = contentW - m * 2;
		const th = 16;
		const prog = clamp01(g / (2 * WINDOW));
		ctx.save();
		ctx.beginPath();
		ctx.roundRect(tx0, TRACK_Y, tw, th, 5);
		ctx.fillStyle = c.boxFill;
		ctx.fill();
		ctx.clip();
		ctx.globalAlpha = 0.6;
		ctx.fillStyle = c.line;
		ctx.fillRect(tx0, TRACK_Y, tw * prog, th);
		ctx.restore();
		ctx.save();
		ctx.strokeStyle = c.boxStroke;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.roundRect(tx0, TRACK_Y, tw, th, 5);
		ctx.moveTo(tx0 + tw / 2, TRACK_Y);
		ctx.lineTo(tx0 + tw / 2, TRACK_Y + th);
		ctx.stroke();
		ctx.restore();
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.font = `600 10.5px ${FONT}`;
		ctx.fillStyle = c.text;
		ctx.fillText(L.track[0], tx0 + tw / 4, TRACK_Y + th / 2 + 0.5);
		ctx.fillText(L.track[1], tx0 + (tw * 3) / 4, TRACK_Y + th / 2 + 0.5);
		if (g >= 0) {
			const cx = tx0 + tw * prog;
			ctx.save();
			ctx.strokeStyle = c.text;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(cx, TRACK_Y - 3);
			ctx.lineTo(cx, TRACK_Y + th + 3);
			ctx.stroke();
			ctx.restore();
		}

		// 하단 캡션
		const step = Math.max(0, STEPS.findIndex((st) => t < st.until));
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.font = `500 12px ${FONT}`;
		ctx.fillStyle = c.text;
		ctx.fillText(STEPS[step].caption[lang], w / 2, HEIGHT - 18);
	};
}

// 언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = { ko: makeScene("ko"), en: makeScene("en") };

export default function TokenBucketDemo({ lang = "ko" }: { lang?: Lang }) {
	const { containerRef, canvasRef } = useCanvasScene(HEIGHT, CYCLE, SCENES[lang]);
	return (
		<div ref={containerRef} style={{ margin: "1.5rem 0" }}>
			<canvas ref={canvasRef} role="img" aria-label={LABELS[lang].aria} style={{ display: "block", width: "100%" }} />
		</div>
	);
}

import { type Colors, clamp01, ease, FONT, lerp, palette, useCanvasScene } from "@/materials/shared";

// 구간 하나가 한동안 막혔다가 풀릴 때 구조마다 S3와 분석 플랫폼의 건수가 어떻게 되는지 재생한다.
// serial 변형
//   위: 뒤쪽 분석 플랫폼 적재가 막히면 이벤트가 SQS에 남는다. 복구되면 쌓인 것을 차례로 내보내 따라잡는다.
//   아래: 아카이브 경로(SNS → Firehose → S3)만 실패하면 분석 경로에는 들어가고 S3에서는 빠진다.
//   SNS는 기본 설정에서 재시도가 소진되면 이벤트를 버리므로, 복구된 뒤에도 두 건수가 어긋난 채로 남는다.
// stream 변형
//   위: serial 변형의 아래 레인과 같은 SNS fan-out과 같은 장애.
//   아래: 워커가 스트림에 쓰고 아카이브 소비자(Firehose → S3)와 분석 소비자(Lambda → 분석 플랫폼)가 따로 읽는다.
//   같은 시간대에 아카이브 소비자가 멈추면 읽히지 않은 이벤트가 스트림에 남고, 복구되면 멈춘 자리부터 읽어 따라잡는다.
type Variant = "serial" | "stream";

const HEIGHT: Record<Variant, number> = { serial: 282, stream: 328 };
const UNTIL: Record<Variant, number[]> = {
	serial: [2400, 3700, 5000, 6600, 9800, 13000],
	stream: [2400, 3700, 5300, 6600, 9800, 13000],
};
const CYCLE = 13000;

const EVERY = 600; // 워커가 이벤트를 내보내는 간격
const LEG = 300; // 상자 하나를 건너는 시간
const STOP = 9000; // 이 시각부터는 새 이벤트를 내보내지 않는다
const FAIL_START = 2400;
const FAIL_END = 6600;
const RETRY = 2400; // SNS가 아카이브 경로로 다시 보내 보는 기간
const DRAIN = 200; // 복구 뒤 쌓인 것을 하나씩 내보내는 간격

const failing = (t: number) => t >= FAIL_START && t < FAIL_END;

type SerialEv = { emit: number; s3: number; sqs: number; leave: number; done: number };
type FanEv = {
	emit: number;
	sns: number;
	analytics: number;
	failed: boolean;
	retryAt: number | null;
	droppedAt: number | null;
	s3: number | null;
};
type StreamEv = { emit: number; stream: number; read: number; analytics: number; s3: number };

// 직렬: 막힌 동안 SQS에 도착한 이벤트는 SQS에 남고, 복구되면 도착한 순서대로 빠져나간다.
function buildSerial(): SerialEv[] {
	const evs: SerialEv[] = [];
	let prev = Number.NEGATIVE_INFINITY;
	for (let e = 0; e < STOP; e += EVERY) {
		const sqs = e + 2 * LEG;
		const leave = Math.max(failing(sqs) ? FAIL_END : sqs, prev + DRAIN);
		prev = leave;
		evs.push({ emit: e, s3: e + LEG, sqs, leave, done: leave + 2 * LEG });
	}
	return evs;
}

// fan-out: 분석 경로는 늘 지나가고, 아카이브 경로는 실패하는 동안 SNS가 재시도하다 기간이 끝나면 버린다.
function buildFanout(): FanEv[] {
	const evs: FanEv[] = [];
	let retried = 0;
	for (let e = 0; e < STOP; e += EVERY) {
		const sns = e + LEG;
		const failed = failing(sns);
		let retryAt: number | null = null;
		let droppedAt: number | null = null;
		let s3: number | null = failed ? null : sns + 2 * LEG;
		if (failed && sns + RETRY > FAIL_END) {
			retryAt = FAIL_END + retried * DRAIN;
			s3 = retryAt + 2 * LEG;
			retried += 1;
		} else if (failed) {
			droppedAt = sns + RETRY;
		}
		evs.push({ emit: e, sns, analytics: sns + 3 * LEG, failed, retryAt, droppedAt, s3 });
	}
	return evs;
}

// 스트림: 분석 소비자는 들어오는 대로 읽는다. 아카이브 소비자는 멈춘 동안 들어온 레코드를 스트림에 남겨 두고,
// 복구되면 멈춘 자리부터 차례로 읽는다. fan-out과 같은 이벤트가 같은 시각에 스트림에 도착한다.
function buildStream(): StreamEv[] {
	const evs: StreamEv[] = [];
	let prev = Number.NEGATIVE_INFINITY;
	for (let e = 0; e < STOP; e += EVERY) {
		const stream = e + LEG;
		const read = Math.max(failing(stream) ? FAIL_END : stream, prev + DRAIN);
		prev = read;
		evs.push({ emit: e, stream, read, analytics: stream + 2 * LEG, s3: read + 2 * LEG });
	}
	return evs;
}

const SERIAL = buildSerial();
const FANOUT = buildFanout();
const STREAM = buildStream();
const CAUGHT_UP = Math.max(...SERIAL.map((s) => s.done));
// 멈춘 동안 밀린 마지막 레코드가 S3에 닿는 시각
const STREAM_CAUGHT_UP = Math.max(...STREAM.filter((e) => e.read > e.stream).map((e) => e.s3));

const LABELS = {
	ko: {
		lanes: { serial: "S3 직렬", fanout: "SNS fan-out", stream: "로그 스트림" },
		worker: "워커",
		s3: "S3",
		sqs: "SQS",
		lambda: "Lambda",
		analytics: "분석 플랫폼",
		sns: "SNS",
		firehose: "Firehose",
		stream: "스트림",
		queued: (n: number) => `대기 ${n}건`,
		unread: (n: number) => `안 읽음 ${n}건`,
		stalled: "막힘",
		stopped: "멈춤",
		catchingUp: "따라잡는 중",
		caughtUp: "따라잡음",
		retrying: (n: number) => `재시도 ${n}건`,
		dropped: (n: number) => `버림 ${n}건`,
		failing: "실패 중",
		backfill: "백필 필요",
		counter: (s3: number, an: number) => `S3 ${s3}건 · 분석 플랫폼 ${an}건`,
		captions: {
			serial: [
				"① 같은 이벤트가 두 구조로 흐른다",
				"② 직렬은 뒤쪽이 막혀 SQS에 쌓인다",
				"③ fan-out은 아카이브 경로만 실패한다",
				"④ SNS는 재시도가 끝나면 이벤트를 버린다",
				"⑤ 복구되면 직렬은 쌓인 것을 따라잡는다",
				"⑥ fan-out은 백필하기 전까지 어긋난 채 남는다",
			],
			stream: [
				"① 같은 이벤트가 두 구조로 흐른다",
				"② 두 구조 모두 아카이브 쪽이 멈춘다",
				"③ SNS는 재시도가 끝나면 이벤트를 버린다",
				"④ 스트림은 읽히지 않은 이벤트를 남겨 둔다",
				"⑤ 복구되면 스트림 쪽은 멈춘 자리부터 읽는다",
				"⑥ fan-out만 백필하기 전까지 어긋난 채 남는다",
			],
		},
		aria: {
			serial:
				"S3 직렬 파이프라인과 SNS fan-out에서 구간 하나가 한동안 막혔다가 풀릴 때를 비교하는 애니메이션. 위 레인은 워커가 S3에 쓰고, 객체 생성 알림이 SQS와 Lambda를 거쳐 분석 플랫폼으로 흐른다. 뒤쪽의 분석 플랫폼 적재가 막히면 이벤트가 SQS에 쌓여 분석 플랫폼 건수가 S3보다 뒤처지지만, 복구되면 쌓인 것을 스스로 따라잡아 두 건수가 같아진다. S3가 단일 원천이라 사람이 대조할 일이 없다. 아래 레인은 워커가 SNS에 발행하고, SNS가 Firehose를 거쳐 S3로 가는 아카이브 경로와 SQS와 Lambda를 거쳐 분석 플랫폼으로 가는 분석 경로로 나눠 보낸다. 아카이브 경로만 실패하면 분석 플랫폼에는 들어가고 S3에서는 빠진다. SNS는 기본 설정에서 재시도가 끝나면 이벤트를 버리므로, 복구된 뒤에도 S3 건수가 분석 플랫폼보다 적은 채로 남고 누군가 백필해야 맞춰진다.",
			stream:
				"SNS fan-out과 로그 스트림에 같은 장애를 걸어 비교하는 애니메이션. 두 레인에는 같은 이벤트가 같은 순서로 들어가고, 같은 시간대에 아카이브 쪽이 멈췄다가 같은 시점에 복구된다. 위 레인은 워커가 SNS에 발행하고, SNS가 Firehose를 거쳐 S3로 가는 아카이브 경로와 SQS와 Lambda를 거쳐 분석 플랫폼으로 가는 분석 경로로 나눠 보낸다. 아카이브 경로가 실패하는 동안 SNS는 재시도하다가 재시도가 끝난 이벤트를 버리므로, 복구된 뒤에도 S3 건수가 분석 플랫폼보다 적은 채로 남고 누군가 백필해야 맞춰진다. 아래 레인은 워커가 스트림에 쓰고, 아카이브 소비자인 Firehose가 스트림을 읽어 S3에 쓰며, 분석 소비자인 Lambda가 같은 스트림을 따로 읽어 분석 플랫폼에 적재한다. 아카이브 소비자가 멈춘 동안 읽히지 않은 이벤트는 스트림에 남아 쌓이고, 복구되면 Firehose가 멈춘 자리부터 다시 읽어 S3 건수가 분석 플랫폼을 따라잡는다. 마지막 화면에서 fan-out은 두 건수가 어긋나 있고 스트림은 같다.",
		},
	},
	en: {
		lanes: { serial: "Serial S3", fanout: "SNS fan-out", stream: "Log stream" },
		worker: "Worker",
		s3: "S3",
		sqs: "SQS",
		lambda: "Lambda",
		analytics: "Analysis platform",
		sns: "SNS",
		firehose: "Firehose",
		stream: "Stream",
		queued: (n: number) => `${n} queued`,
		unread: (n: number) => `${n} unread`,
		stalled: "stalled",
		stopped: "stopped",
		catchingUp: "catching up",
		caughtUp: "caught up",
		retrying: (n: number) => `retrying ${n}`,
		dropped: (n: number) => `${n} dropped`,
		failing: "failing",
		backfill: "needs backfill",
		counter: (s3: number, an: number) => `S3 ${s3} · analysis platform ${an}`,
		captions: {
			serial: [
				"① The same events flow through both designs",
				"② Serial: the back end stalls and SQS piles up",
				"③ Fan-out: only the archive path fails",
				"④ SNS drops events once its retries run out",
				"⑤ On recovery, serial catches up on its own",
				"⑥ Fan-out stays divergent until someone backfills",
			],
			stream: [
				"① The same events flow through both designs",
				"② The archive side stops in both designs",
				"③ SNS drops events once its retries run out",
				"④ The stream keeps events not yet read",
				"⑤ On recovery, the stream side resumes reading",
				"⑥ Only fan-out stays divergent until backfilled",
			],
		},
		aria: {
			serial:
				"Animation comparing a serial S3 pipeline and SNS fan-out when one stretch stalls for a while and then recovers. In the top lane the worker writes to S3, and object-created notifications flow through SQS and Lambda into the analysis platform. When loading into the analysis platform at the back end stalls, events pile up in SQS and the analysis platform count falls behind S3, but after recovery the backlog catches up on its own and the two counts match again. S3 is the single source, so nobody has to cross-check by hand. In the bottom lane the worker publishes to SNS, which splits each event between an archive path through Firehose into S3 and an analysis path through SQS and Lambda into the analysis platform. When only the archive path fails, events reach the analysis platform but are missing from S3. With default settings SNS drops an event once its retries run out, so even after recovery the S3 count stays below the analysis platform count until someone runs a backfill.",
			stream:
				"Animation that puts the same outage through SNS fan-out and a log stream. The same events enter both lanes in the same order, the archive side stops during the same stretch, and both recover at the same moment. In the top lane the worker publishes to SNS, which splits each event between an archive path through Firehose into S3 and an analysis path through SQS and Lambda into the analysis platform. While the archive path fails, SNS keeps retrying and drops each event whose retries run out, so even after recovery the S3 count stays below the analysis platform count until someone runs a backfill. In the bottom lane the worker writes to a stream. Firehose reads it as the archive consumer and writes to S3, while Lambda reads the same stream on its own as the analysis consumer and loads the analysis platform. While the archive consumer is stopped, unread events stay in the stream, and after recovery Firehose resumes from where it stopped, so the S3 count catches up with the analysis platform. In the final frame the fan-out counts disagree and the stream counts match.",
		},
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

function shape(ctx: CanvasRenderingContext2D, p: Pt, w: number, h: number, c: Colors, stroke: string) {
	ctx.beginPath();
	ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, 8);
	ctx.fillStyle = c.boxFill;
	ctx.fill();
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

// 상자 폭에 한 줄로 들어가지 않으면 띄어쓰기에서 두 줄로 나눈다.
function title(ctx: CanvasRenderingContext2D, p: Pt, s: string, w: number, size: number, c: Colors) {
	ctx.font = `600 ${size}px ${FONT}`;
	ctx.fillStyle = c.text;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	if (ctx.measureText(s).width <= w - 8 || !s.includes(" ")) {
		ctx.fillText(s, p.x, p.y);
		return;
	}
	const cut = s.indexOf(" ");
	ctx.fillText(s.slice(0, cut), p.x, p.y - size * 0.6);
	ctx.fillText(s.slice(cut + 1), p.x, p.y + size * 0.6);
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

function link(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, color: string, dashed: boolean) {
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = dashed ? 1.8 : 1.5;
	if (dashed) ctx.setLineDash([4, 3]);
	ctx.beginPath();
	ctx.moveTo(a.x, a.y);
	ctx.lineTo(b.x, b.y);
	ctx.stroke();
	ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, p: Pt, color: string) {
	ctx.beginPath();
	ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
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

// 중심이 a인 상자의 테두리에서 b 쪽으로 pad만큼 나간 점. 선과 점이 상자 안의 글자를 가리지 않게 테두리 사이에만 그린다.
function rim(a: Pt, b: Pt, hw: number, hh: number, pad: number): Pt {
	const dx = b.x - a.x || 1e-9;
	const dy = b.y - a.y || 1e-9;
	const s = Math.min(hw / Math.abs(dx), hh / Math.abs(dy)) + pad / Math.hypot(dx, dy);
	return { x: a.x + dx * s, y: a.y + dy * s };
}

function caption(ctx: CanvasRenderingContext2D, s: string, w: number, y: number, c: Colors) {
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillStyle = c.text;
	ctx.font = `500 12px ${FONT}`;
	if (ctx.measureText(s).width > w - 16) ctx.font = `500 11px ${FONT}`;
	ctx.fillText(s, w / 2, y);
}

// 한 프레임을 그리는 데 필요한 것. 레인 함수들이 나눠 쓴다.
type Frame = {
	ctx: CanvasRenderingContext2D;
	c: Colors;
	L: (typeof LABELS)[Lang];
	w: number;
	m: number;
	bw: number;
	bh: number;
	size: number;
	t: number;
	col: (i: number) => number;
	fade: (at: number, dur?: number) => number;
	under: (p: Pt, dy?: number) => number;
	go: (t0: number, a: Pt, b: Pt, color: string) => void;
	wire: (a: Pt, b: Pt, color: string, dashed: boolean) => void;
};

// 레인 이름과 오른쪽 위의 건수 칩
function heading(f: Frame, y: number, name: string, counter: string, t: Tone) {
	const { ctx, c, m, w } = f;
	ctx.font = `600 12.5px ${FONT}`;
	ctx.fillStyle = c.text;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.fillText(name, m, y + 12);
	chip(ctx, w - m, y + 12, counter, c, t, 1, m, w - m);
}

// 워커 → S3 → SQS → Lambda → 분석 플랫폼
function serialLane(f: Frame, y0: number) {
	const { ctx, c, L, m, w, bw, bh, size, t, col, fade, under, go, wire } = f;
	const trouble = failing(t);
	const row = y0 + 52;
	const worker = { x: col(0), y: row };
	const s3 = { x: col(1), y: row };
	const sqs = { x: col(2), y: row };
	const lambda = { x: col(3), y: row };
	const analytics = { x: col(4), y: row };

	const s3n = SERIAL.filter((e) => e.s3 <= t).length;
	const ann = SERIAL.filter((e) => e.done <= t).length;
	const queued = SERIAL.filter((e) => t >= e.sqs && t < e.leave).length;
	const lagging = t >= FAIL_START && t < CAUGHT_UP;

	heading(f, y0, L.lanes.serial, L.counter(s3n, ann), lagging ? "amber" : t >= CAUGHT_UP ? "green" : "neutral");

	wire(worker, s3, c.line, false);
	wire(s3, sqs, c.line, false);
	wire(sqs, lambda, c.line, false);
	wire(lambda, analytics, trouble ? c.red : c.line, trouble);

	shape(ctx, worker, bw, bh, c, c.boxStroke);
	shape(ctx, s3, bw, bh, c, c.boxStroke);
	shape(ctx, sqs, bw, bh, c, queued > 0 ? c.amber : c.boxStroke);
	shape(ctx, lambda, bw, bh, c, c.boxStroke);
	shape(ctx, analytics, bw, bh, c, trouble ? c.red : c.boxStroke);

	for (const e of SERIAL) {
		go(e.emit, worker, s3, c.blue);
		go(e.s3, s3, sqs, c.blue);
		go(e.leave, sqs, lambda, c.blue);
		go(e.leave + LEG, lambda, analytics, c.blue);
	}

	title(ctx, worker, L.worker, bw, size, c);
	title(ctx, s3, L.s3, bw, size, c);
	title(ctx, sqs, L.sqs, bw, size, c);
	title(ctx, lambda, L.lambda, bw, size, c);
	title(ctx, analytics, L.analytics, bw, size, c);

	if (queued > 0) chip(ctx, sqs.x, under(sqs), L.queued(queued), c, "amber", 1, m, w - m);
	if (trouble) chip(ctx, analytics.x, under(analytics), L.stalled, c, "red", 1, m, w - m);
	else if (t >= FAIL_END && t < CAUGHT_UP) chip(ctx, analytics.x, under(analytics), L.catchingUp, c, "amber", 1, m, w - m);
	else if (t >= CAUGHT_UP) chip(ctx, analytics.x, under(analytics), L.caughtUp, c, "green", fade(CAUGHT_UP), m, w - m);
}

// 워커 → SNS → 분석 경로(SQS → Lambda → 분석 플랫폼)와 아카이브 경로(Firehose → S3)
function fanoutLane(f: Frame, y1: number, backfillAt: number) {
	const { ctx, c, L, m, w, bw, bh, size, t, col, fade, under, go, wire } = f;
	const trouble = failing(t);
	const upper = y1 + 50;
	const mid = y1 + 74;
	const lower = y1 + 98;
	const worker = { x: col(0), y: mid };
	const sns = { x: col(1), y: mid };
	const sqs = { x: col(2), y: upper };
	const lambda = { x: col(3), y: upper };
	const analytics = { x: col(4), y: upper };
	const firehose = { x: col(2), y: lower };
	const s3 = { x: col(3), y: lower };
	const failPt = along(sns, firehose, 0.5);

	const s3n = FANOUT.filter((e) => e.s3 !== null && e.s3 <= t).length;
	const ann = FANOUT.filter((e) => e.analytics <= t).length;
	const retrying = FANOUT.filter((e) => e.failed && t >= e.sns + 200 && t < (e.retryAt ?? e.droppedAt ?? 0)).length;
	const dropped = FANOUT.filter((e) => e.droppedAt !== null && e.droppedAt <= t).length;

	heading(f, y1, L.lanes.fanout, L.counter(s3n, ann), dropped > 0 ? "red" : "neutral");

	wire(worker, sns, c.line, false);
	wire(sns, sqs, c.line, false);
	wire(sqs, lambda, c.line, false);
	wire(lambda, analytics, c.line, false);
	wire(sns, firehose, trouble ? c.red : c.line, trouble);
	wire(firehose, s3, c.line, false);

	shape(ctx, worker, bw, bh, c, c.boxStroke);
	shape(ctx, sns, bw, bh, c, retrying > 0 ? c.amber : c.boxStroke);
	shape(ctx, sqs, bw, bh, c, c.boxStroke);
	shape(ctx, lambda, bw, bh, c, c.boxStroke);
	shape(ctx, analytics, bw, bh, c, c.boxStroke);
	shape(ctx, firehose, bw, bh, c, trouble ? c.red : c.boxStroke);
	shape(ctx, s3, bw, bh, c, c.boxStroke);

	const failFrom = rim(sns, firehose, bw / 2, bh / 2, -2);
	for (const e of FANOUT) {
		go(e.emit, worker, sns, c.blue);
		// 분석 경로는 실패와 상관없이 지나간다.
		go(e.sns, sns, sqs, c.blue);
		go(e.sns + LEG, sqs, lambda, c.blue);
		go(e.sns + 2 * LEG, lambda, analytics, c.blue);
		// 아카이브 경로
		if (!e.failed) {
			go(e.sns, sns, firehose, c.blue);
			go(e.sns + LEG, firehose, s3, c.blue);
			continue;
		}
		if (t >= e.sns && t < e.sns + 200) dot(ctx, along(failFrom, failPt, ease((t - e.sns) / 200)), c.red);
		cross(ctx, failPt, 5, c.red, t >= e.sns + 200 ? 1 - fade(e.sns + 350, 300) : 0);
		if (e.retryAt !== null) {
			go(e.retryAt, sns, firehose, c.blue);
			go(e.retryAt + LEG, firehose, s3, c.blue);
		}
	}

	title(ctx, worker, L.worker, bw, size, c);
	title(ctx, sns, L.sns, bw, size, c);
	title(ctx, sqs, L.sqs, bw, size, c);
	title(ctx, lambda, L.lambda, bw, size, c);
	title(ctx, analytics, L.analytics, bw, size, c);
	title(ctx, firehose, L.firehose, bw, size, c);
	title(ctx, s3, L.s3, bw, size, c);

	// SNS 아래: 다시 보내 보는 중인 것과 끝내 버린 것
	for (const e of FANOUT) {
		if (e.droppedAt !== null && t >= e.droppedAt) {
			cross(ctx, failPt, 6, c.red, 1 - fade(e.droppedAt + 150, 400));
		}
	}
	if (retrying > 0) chip(ctx, sns.x, under(sns, -1), L.retrying(retrying), c, "amber", 1, m, w - m);
	if (dropped > 0) chip(ctx, sns.x, under(sns, 21), L.dropped(dropped), c, "red", 1, m, w - m);
	if (trouble) chip(ctx, firehose.x, under(firehose), L.failing, c, "red", 1, m, w - m);
	if (t >= backfillAt) chip(ctx, s3.x, under(s3), L.backfill, c, "red", fade(backfillAt), m, w - m);
}

// 워커 → 스트림 → 분석 소비자(Lambda → 분석 플랫폼)와 아카이브 소비자(Firehose → S3)
function streamLane(f: Frame, y2: number) {
	const { ctx, c, L, m, w, bw, bh, size, t, col, fade, under, go, wire } = f;
	const trouble = failing(t);
	const upper = y2 + 50;
	const mid = y2 + 74;
	const lower = y2 + 98;
	const worker = { x: col(0), y: mid };
	const stream = { x: col(1), y: mid };
	const lambda = { x: col(2), y: upper };
	const analytics = { x: col(3), y: upper };
	const firehose = { x: col(2), y: lower };
	const s3 = { x: col(3), y: lower };

	const s3n = STREAM.filter((e) => e.s3 <= t).length;
	const ann = STREAM.filter((e) => e.analytics <= t).length;
	// 스트림에 들어왔지만 아카이브 소비자가 아직 읽지 않은 레코드
	const unread = STREAM.filter((e) => t >= e.stream && t < e.read).length;
	const lagging = t >= FAIL_START && t < STREAM_CAUGHT_UP;

	heading(f, y2, L.lanes.stream, L.counter(s3n, ann), lagging ? "amber" : t >= STREAM_CAUGHT_UP ? "green" : "neutral");

	wire(worker, stream, c.line, false);
	wire(stream, lambda, c.line, false);
	wire(lambda, analytics, c.line, false);
	wire(stream, firehose, trouble ? c.red : c.line, trouble);
	wire(firehose, s3, c.line, false);

	shape(ctx, worker, bw, bh, c, c.boxStroke);
	shape(ctx, stream, bw, bh, c, unread > 0 ? c.amber : c.boxStroke);
	shape(ctx, lambda, bw, bh, c, c.boxStroke);
	shape(ctx, analytics, bw, bh, c, c.boxStroke);
	shape(ctx, firehose, bw, bh, c, trouble ? c.red : c.boxStroke);
	shape(ctx, s3, bw, bh, c, c.boxStroke);

	for (const e of STREAM) {
		go(e.emit, worker, stream, c.blue);
		go(e.stream, stream, lambda, c.blue);
		go(e.stream + LEG, lambda, analytics, c.blue);
		go(e.read, stream, firehose, c.blue);
		go(e.read + LEG, firehose, s3, c.blue);
	}

	title(ctx, worker, L.worker, bw, size, c);
	title(ctx, stream, L.stream, bw, size, c);
	title(ctx, lambda, L.lambda, bw, size, c);
	title(ctx, analytics, L.analytics, bw, size, c);
	title(ctx, firehose, L.firehose, bw, size, c);
	title(ctx, s3, L.s3, bw, size, c);

	if (unread > 0) chip(ctx, stream.x, under(stream, -1), L.unread(unread), c, "amber", 1, m, w - m);
	if (trouble) chip(ctx, firehose.x, under(firehose), L.stopped, c, "red", 1, m, w - m);
	else if (t >= FAIL_END && t < STREAM_CAUGHT_UP) chip(ctx, firehose.x, under(firehose), L.catchingUp, c, "amber", 1, m, w - m);
	if (t >= STREAM_CAUGHT_UP) chip(ctx, s3.x, under(s3), L.caughtUp, c, "green", fade(STREAM_CAUGHT_UP), m, w - m);
}

function makeScene(lang: Lang, variant: Variant) {
	const L = LABELS[lang];
	const until = UNTIL[variant];
	return (ctx: CanvasRenderingContext2D, w: number, t: number, dark: boolean) => {
		const c = palette(dark);
		const m = 8;
		const inner = w - m * 2;
		const bw = Math.min(100, Math.max(54, inner * 0.16));
		const bh = 38;
		const pitch = (inner - bw) / 4;
		const step = until.findIndex((u) => t < u);
		const f: Frame = {
			ctx,
			c,
			L,
			w,
			m,
			bw,
			bh,
			size: w < 480 ? 11 : 12,
			t,
			col: (i) => m + bw / 2 + i * pitch,
			fade: (at, dur = 300) => clamp01((t - at) / dur),
			under: (p, dy = 0) => p.y + bh / 2 + 13 + dy,
			// 구간 [t0, t0 + LEG) 동안 a의 테두리에서 b의 테두리로 움직이는 점.
			go: (t0, a, b, color) => {
				if (t < t0 || t >= t0 + LEG) return;
				const p0 = rim(a, b, bw / 2, bh / 2, -2);
				const p1 = rim(b, a, bw / 2, bh / 2, -2);
				dot(ctx, along(p0, p1, ease((t - t0) / LEG)), color);
			},
			wire: (a, b, color, dashed) =>
				link(ctx, rim(a, b, bw / 2, bh / 2, 0), rim(b, a, bw / 2, bh / 2, 0), color, dashed),
		};

		if (variant === "serial") {
			serialLane(f, 0);
			fanoutLane(f, 104, until[4]);
		} else {
			// 위는 serial 변형의 아래 레인과 같은 fan-out, 아래는 같은 장애를 겪는 로그 스트림
			fanoutLane(f, 0, until[4]);
			streamLane(f, 150);
		}

		caption(ctx, L.captions[variant][step], w, HEIGHT[variant] - 14, c);
	};
}

// 변형·언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = {
	serial: { ko: makeScene("ko", "serial"), en: makeScene("en", "serial") },
	stream: { ko: makeScene("ko", "stream"), en: makeScene("en", "stream") },
};

export default function SerialFanoutDemo({ lang = "ko", variant = "serial" }: { lang?: Lang; variant?: Variant }) {
	const { containerRef, canvasRef } = useCanvasScene(HEIGHT[variant], CYCLE, SCENES[variant][lang]);
	return (
		<div ref={containerRef} style={{ margin: "1.5rem 0" }}>
			<canvas
				ref={canvasRef}
				role="img"
				aria-label={LABELS[lang].aria[variant]}
				style={{ display: "block", width: "100%" }}
			/>
		</div>
	);
}

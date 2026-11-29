import { CanvasFigure, caption, seg } from "@/materials/aws-vpc-subnet-eni/canvas";
import {
	browserFrame,
	CHEAPEST,
	center,
	flights,
	type Lang,
	pageBg,
	type Rect,
	ROUTES,
	roundRect,
	searchForm,
	tag,
	tally,
	text,
} from "@/materials/agentic-web/mock";
import { type Colors, ease, FONT, lerp, palette } from "@/materials/shared";

// 화면을 찍고, 읽고, 누르기를 되풀이하며 가상의 항공권 사이트를 한 칸씩 채워 가는 에이전트 애니메이션.
const HEIGHT = 380;
const SNAP = 500;
const READ = 800;
const ACT = 1000;
const TURN = SNAP + READ + ACT;
const DONE = TURN * 6;
const CYCLE = DONE + 2400;
type Target = "from" | "to" | "date" | "search" | "close" | "pick";
type Turn = { target: Target; typed?: string; caption: string };

const LABELS: Record<
	Lang,
	{ aria: string; turns: readonly Turn[]; final: string; popup: readonly [string, string, string]; reading: string; chips: readonly [string, string, string]; loop: string }
> = {
	ko: {
		aria: "가상의 항공권 사이트에서 에이전트가 예약을 진행하는 애니메이션. 에이전트는 화면을 찍어 모델에게 보여주고, 모델이 화면을 읽어 누를 곳을 고르면 그 자리를 누른다. 출발지, 도착지, 날짜를 한 칸씩 채우고 검색 버튼을 누를 때마다 이 순서를 되풀이한다. 검색 뒤에 예상하지 못한 팝업이 떠서 닫는 데 한 번이 더 들고, 마지막으로 결과에서 가장 싼 편을 누른다. 가장 싼 편을 고르기까지 화면을 여섯 장 찍고 모델을 여섯 번 불렀다.",
		turns: [
			{ target: "from", typed: "김포", caption: "① 화면을 찍어 읽고, 출발지 칸을 눌러 “김포”를 친다" },
			{ target: "to", typed: "제주", caption: "② 다시 찍어 읽고, 도착지 칸에 “제주”를 친다" },
			{ target: "date", typed: "다음 주 금요일", caption: "③ 날짜 칸도 같은 순서로 채운다" },
			{ target: "search", caption: "④ 또 찍어 읽고, 검색 버튼을 찾아 누른다" },
			{ target: "close", caption: "⑤ 예상하지 못한 팝업이 떠서 닫는 데 한 번이 더 든다" },
			{ target: "pick", caption: "⑥ 결과를 찍어 읽고, 가장 싼 편을 누른다" },
		],
		final: "가장 싼 편을 고르기까지 화면 6장, 모델 호출 6번",
		popup: ["앱에서 예약하면 5% 할인", "지금 설치하고 쿠폰 받기", "닫기"],
		reading: "모델이 화면을 읽는 중",
		chips: ["찍기", "읽기", "누르기"],
		loop: "화면이 바뀌면 다시",
	},
	en: {
		aria: "Animation of an agent booking on a fictional airline site. The agent captures the screen and shows it to the model; the model reads it and picks where to click, and the agent clicks there. It repeats this for the From, To, and Date fields and the Search button. After the search an unexpected popup costs one more round to close, and finally it clicks the cheapest flight in the results. Picking the cheapest flight took six screenshots and six model calls.",
		turns: [
			{ target: "from", typed: "Gimpo", caption: "① Capture, read, click the From field, and type “Gimpo”" },
			{ target: "to", typed: "Jeju", caption: "② Capture and read again, then type “Jeju” in the To field" },
			{ target: "date", typed: "next Friday", caption: "③ Fill in the Date field the same way" },
			{ target: "search", caption: "④ Capture and read again, then find and click Search" },
			{ target: "close", caption: "⑤ An unexpected popup costs one more round to close" },
			{ target: "pick", caption: "⑥ Capture and read the results, then click the cheapest flight" },
		],
		final: "6 screenshots and 6 model calls to pick the cheapest flight",
		popup: ["5% off when you book in the app", "Install now and get a coupon", "Close"],
		reading: "The model is reading the screen",
		chips: ["Capture", "Read", "Click"],
		loop: "repeat on every new screen",
	},
};

function layout(w: number) {
	const bw = Math.min(w - 16, 520);
	const bx = (w - bw) / 2;
	const by = 34;
	const bh = 236;
	const cy = by + 26; // 주소창 아래 내용의 시작
	const fx = bx + 64;
	const fw = bw - 64 - 16;
	const field = (i: number): Rect => ({ x: fx, y: cy + 20 + i * 38, w: fw, h: 28 });
	const row = (i: number): Rect => ({ x: bx + 16, y: cy + 44 + i * 40, w: bw - 32, h: 32 });
	const pw = Math.min(bw - 40, 260);
	const popup: Rect = { x: bx + (bw - pw) / 2, y: cy + 40, w: pw, h: 104 };
	const close: Rect = { x: popup.x + popup.w - 76, y: popup.y + popup.h - 40, w: 60, h: 28 };
	const search: Rect = { x: bx + bw - 16 - 88, y: cy + 20 + 3 * 38 + 4, w: 88, h: 30 };
	const targets: Record<Target, Rect> = {
		from: field(0),
		to: field(1),
		date: field(2),
		search,
		close,
		pick: row(CHEAPEST),
	};
	return { bx, by, bw, bh, cy, field, row, popup, close, search, targets };
}

function cursor(ctx: CanvasRenderingContext2D, x: number, y: number, c: Colors, bg: string) {
	const pts = [
		[0, 0],
		[0, 17],
		[4.5, 13],
		[7.5, 20],
		[10.5, 18.8],
		[7.5, 12],
		[13, 12],
	];
	ctx.beginPath();
	ctx.moveTo(x + pts[0][0], y + pts[0][1]);
	for (const [px, py] of pts.slice(1)) ctx.lineTo(x + px, y + py);
	ctx.closePath();
	ctx.fillStyle = c.text;
	ctx.fill();
	ctx.strokeStyle = bg;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

// 화면을 찍을 때 브라우저 네 귀퉁이에 뜨는 뷰파인더 표시
function viewfinder(ctx: CanvasRenderingContext2D, r: Rect, color: string, alpha: number) {
	const d = 14;
	const pad = 4;
	const x0 = r.x - pad;
	const y0 = r.y - pad;
	const x1 = r.x + r.w + pad;
	const y1 = r.y + r.h + pad;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.strokeStyle = color;
	ctx.lineWidth = 2.5;
	ctx.lineCap = "round";
	ctx.beginPath();
	for (const [cx, cy, sx, sy] of [
		[x0, y0, 1, 1],
		[x1, y0, -1, 1],
		[x0, y1, 1, -1],
		[x1, y1, -1, -1],
	]) {
		ctx.moveTo(cx, cy + sy * d);
		ctx.lineTo(cx, cy);
		ctx.lineTo(cx + sx * d, cy);
	}
	ctx.stroke();
	ctx.restore();
}

function makeScene(lang: Lang) {
	const T = LABELS[lang];
	const TURNS = T.turns;
	const FLIGHTS = flights(lang);
	return (ctx: CanvasRenderingContext2D, w: number, rawT: number, dark: boolean) => {
		// 첫 프레임의 시각이 시작 시각보다 앞서면 t가 음수로 들어온다.
		const t = Math.max(0, rawT);
		const c = palette(dark);
		const bg = pageBg(dark);
		const L = layout(w);
		const done = t >= DONE;
		const k = done ? TURNS.length - 1 : Math.floor(t / TURN);
		const local = done ? TURN : t - k * TURN;
		const phase = local < SNAP ? "snap" : local < SNAP + READ ? "read" : "act";
		const pSnap = seg(local, 0, SNAP);
		const pRead = seg(local, SNAP, SNAP + READ);
		const pAct = seg(local, SNAP + READ, TURN);
		const clicked = pAct >= 0.5;

		// 각 칸과 화면이 지금 어떤 상태인지
		const typedOf = (i: number) => {
			const turn = TURNS[i];
			if (!turn.typed) return "";
			if (k > i) return turn.typed;
			if (k < i) return "";
			const n = Math.floor(seg(pAct, 0.55, 0.95) * turn.typed.length);
			return turn.typed.slice(0, n);
	};
	const searched = k > 3 || (k === 3 && clicked);
	const popupAlpha = k === 3 ? seg(pAct, 0.7, 0.95) : k === 4 ? 1 - seg(pAct, 0.5, 0.75) : 0;
	const picked = k === 5 && clicked;

	tally(ctx, c, w, k + 1, k + (phase === "snap" ? 0 : 1), lang);
	const browser: Rect = { x: L.bx, y: L.by, w: L.bw, h: L.bh };
	browserFrame(ctx, c, bg, browser, lang);

	if (!searched) {
		searchForm(ctx, c, bg, L.bx + 18, [0, 1, 2].map(L.field), L.search, [0, 1, 2].map(typedOf), k === 3 && pAct >= 0.45, lang);
	} else {
		// 검색 결과
		text(ctx, ROUTES[lang], L.bx + 18, L.cy + 22, c.sub, `500 12px ${FONT}`);
		FLIGHTS.forEach((f, i) => {
			const r = L.row(i);
			const sel = picked && i === CHEAPEST;
			roundRect(ctx, r, 6, sel ? c.greenFill : bg, sel ? c.green : c.boxStroke, sel ? 1.5 : 1);
			text(ctx, f.time, r.x + 12, r.y + r.h / 2 + 0.5, c.text, `500 12.5px ${FONT}`);
			text(ctx, f.price, r.x + r.w - 12, r.y + r.h / 2 + 0.5, sel ? c.green : c.text, `600 12.5px ${FONT}`, "right");
		});

		// 검색 직후 뜨는 팝업
		if (popupAlpha > 0) {
			ctx.save();
			ctx.globalAlpha = popupAlpha;
			ctx.beginPath();
			ctx.roundRect(L.bx + 1, L.cy + 1, L.bw - 2, L.bh - 27, [0, 0, 9, 9]);
			ctx.fillStyle = dark ? "rgba(0, 0, 0, 0.55)" : "rgba(33, 37, 41, 0.28)";
			ctx.fill();
			roundRect(ctx, L.popup, 10, bg, c.boxStroke, 1.5);
			text(ctx, T.popup[0], L.popup.x + L.popup.w / 2, L.popup.y + 26, c.text, `700 13px ${FONT}`, "center");
			text(ctx, T.popup[1], L.popup.x + L.popup.w / 2, L.popup.y + 46, c.sub, `400 11.5px ${FONT}`, "center");
			const pressed = k === 4 && pAct >= 0.45;
			roundRect(ctx, L.close, 6, pressed ? c.line : c.boxFill, c.boxStroke);
			text(ctx, T.popup[2], L.close.x + L.close.w / 2, L.close.y + L.close.h / 2 + 0.5, c.text, `600 12px ${FONT}`, "center");
			ctx.restore();
		}
	}

	// ① 찍기: 화면이 번쩍이고 뷰파인더가 뜬다
	if (!done && phase === "snap") {
		ctx.save();
		ctx.globalAlpha = (1 - pSnap) * 0.45;
		roundRect(ctx, browser, 10, dark ? "#ffffff" : c.blueFill);
		ctx.restore();
		viewfinder(ctx, browser, c.blue, 1 - pSnap * 0.3);
	}

	// ② 읽기: 모델이 누를 곳을 고른다
	const target = L.targets[TURNS[k].target];
	const marking = !done && (phase === "read" || (phase === "act" && !clicked));
	if (marking) {
		const a = phase === "read" ? seg(pRead, 0.5, 0.9) : 1;
		ctx.save();
		ctx.globalAlpha = a;
		ctx.setLineDash([5, 4]);
		roundRect(ctx, { x: target.x - 4, y: target.y - 4, w: target.w + 8, h: target.h + 8 }, 8, undefined, c.amber, 2);
		ctx.restore();
	}
	if (!done && phase === "read") {
		const dots = ".".repeat(1 + (Math.floor(local / 200) % 3));
		tag(ctx, `${T.reading}${dots}`, w / 2, L.by + L.bh + 1, c.amber, c.amberFill);
	}

	// ③ 누르기: 커서가 고른 곳으로 가서 누른다
	const home: readonly [number, number] = [L.bx + L.bw - 40, L.by + L.bh - 40];
	const prev = k === 0 ? home : center(L.targets[TURNS[k - 1].target]);
	const here = center(target);
	const mp = phase === "act" ? ease(seg(pAct, 0, 0.45)) : 0;
	const cx = done ? here[0] : lerp(prev[0], here[0], mp);
	const cy = done ? here[1] : lerp(prev[1], here[1], mp);
	if (!done && phase === "act") {
		const rp = seg(pAct, 0.45, 0.75);
		if (rp > 0 && rp < 1) {
			ctx.save();
			ctx.globalAlpha = 1 - rp;
			ctx.strokeStyle = c.green;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(here[0], here[1], 4 + rp * 14, 0, Math.PI * 2);
			ctx.stroke();
			ctx.restore();
		}
	}
	cursor(ctx, cx, cy, c, bg);

	// 찍기 → 읽기 → 누르기 고리
	const chips = [
		{ label: T.chips[0], on: phase === "snap", color: c.blue, fill: c.blueFill },
		{ label: T.chips[1], on: phase === "read", color: c.amber, fill: c.amberFill },
		{ label: T.chips[2], on: phase === "act", color: c.green, fill: c.greenFill },
	];
	ctx.font = `600 12px ${FONT}`;
	const widths = chips.map((ch) => ctx.measureText(ch.label).width + 22);
	const gap = 30;
	const total = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
	let x = w / 2 - total / 2;
	const chipY = L.by + L.bh + 28;
	const mids: number[] = [];
	chips.forEach((ch, i) => {
		const on = ch.on && !done;
		roundRect(ctx, { x, y: chipY - 12, w: widths[i], h: 24 }, 12, on ? ch.fill : c.boxFill, on ? ch.color : c.boxStroke, on ? 1.5 : 1);
		text(ctx, ch.label, x + widths[i] / 2, chipY + 0.5, on ? ch.color : c.sub, `600 12px ${FONT}`, "center");
		mids.push(x + widths[i] / 2);
		x += widths[i];
		if (i < chips.length - 1) text(ctx, "→", x + gap / 2, chipY, c.sub, `500 12px ${FONT}`, "center");
		x += gap;
	});

	// 누르기에서 찍기로 되돌아가는 화살표
	const y0 = chipY + 13;
	const y1 = chipY + 28;
	ctx.save();
	ctx.strokeStyle = c.sub;
	ctx.lineWidth = 1.2;
	ctx.lineJoin = "round";
	ctx.beginPath();
	ctx.moveTo(mids[2], y0);
	ctx.lineTo(mids[2], y1);
	ctx.lineTo(mids[0], y1);
	ctx.lineTo(mids[0], y0 + 5);
	ctx.stroke();
	ctx.fillStyle = c.sub;
	ctx.beginPath();
	ctx.moveTo(mids[0], y0);
	ctx.lineTo(mids[0] - 4, y0 + 6);
	ctx.lineTo(mids[0] + 4, y0 + 6);
	ctx.closePath();
	ctx.fill();
	ctx.font = `500 11px ${FONT}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.strokeStyle = bg;
	ctx.lineWidth = 6;
	ctx.strokeText(T.loop, w / 2, y1);
	ctx.fillText(T.loop, w / 2, y1);
	ctx.restore();

	caption(ctx, c, done ? T.final : TURNS[k].caption, w, HEIGHT - 26);
	};
}

// 언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = { ko: makeScene("ko"), en: makeScene("en") };

export default function ScreenAgentDemo({ lang = "ko" }: { lang?: Lang }) {
	return <CanvasFigure height={HEIGHT} cycle={CYCLE} scene={SCENES[lang]} label={LABELS[lang].aria} />;
}

import { CanvasFigure, caption, pill, seg } from "@/materials/aws-vpc-subnet-eni/canvas";
import {
	browserFrame,
	CHEAPEST,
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
import { FONT, palette } from "@/materials/shared";

// 같은 가상의 항공권 사이트가 에이전트용 기능을 내놓았을 때, 에이전트가 화면 대신 그 기능을 불러 쓰는 애니메이션.
const HEIGHT = 456;
const UNTIL = [1400, 2800, 4200, 5600, 7000];
const DONE = UNTIL[UNTIL.length - 1];
const CYCLE = DONE + 2600;
const LABELS = {
	ko: {
		captions: [
			"① 사이트가 사람용 화면과 따로 에이전트용 기능을 내놓는다",
			"② 모델이 기능 설명을 읽고 무엇을 부를지 정한다",
			"③ 출발지, 도착지, 날짜를 한 번에 넣어 기능을 부른다",
			"④ 사이트가 결과를 화면이 아닌 데이터로 돌려준다",
			"⑤ 모델이 결과를 읽고 가장 싼 편을 고른다",
		],
		final: "가장 싼 편을 고르기까지 화면 0장, 모델 호출 2번",
		call: "항공편 검색(김포, 제주, 다음 주 금요일)",
		returned: "항공편 3건",
		humanUi: "사람용 화면",
		toolName: "항공편 검색",
		forAgents: "에이전트용 기능",
		input: "넣는 값",
		inputValue: "출발지, 도착지, 날짜",
		returns: "돌려주는 값",
		returnsValue: "항공편 목록",
		agent: "에이전트",
		reading: "읽는 중",
		picked: "08:05편 선택",
		received: "받은 데이터",
		aria: "앞의 그림과 같은 가상의 항공권 사이트가 이번에는 사람용 검색 화면과 따로 에이전트용 기능 하나를 내놓는다. 기능의 이름은 항공편 검색이고, 출발지, 도착지, 날짜를 넣으면 항공편 목록을 돌려준다. 모델이 이 설명을 읽고 김포, 제주, 다음 주 금요일을 한 번에 넣어 기능을 부르면, 사이트가 항공편 세 건을 데이터로 돌려준다. 모델이 결과를 읽고 가장 싼 편을 고른다. 입력칸과 버튼은 한 번도 건드리지 않았고, 가장 싼 편을 고르기까지 화면은 한 장도 찍지 않았으며 모델은 두 번 불렀다.",
	},
	en: {
		captions: [
			"① The site offers a function for agents, separate from its UI",
			"② The model reads the description and decides what to call",
			"③ It calls the function with from, to, and date in one go",
			"④ The site returns the results as data, not as a screen",
			"⑤ The model reads the results and picks the cheapest flight",
		],
		final: "0 screenshots and 2 model calls to pick the cheapest flight",
		call: "Search flights(Gimpo, Jeju, next Friday)",
		returned: "3 flights",
		humanUi: "Human UI",
		toolName: "Search flights",
		forAgents: "For agents",
		input: "Input",
		inputValue: "from, to, date",
		returns: "Returns",
		returnsValue: "flight list",
		agent: "Agent",
		reading: "Reading",
		picked: "Picked 08:05",
		received: "Received data",
		aria: "The same fictional airline site as in the previous figure now offers one function for agents, separate from its search UI for people. The function is called Search flights; it takes from, to, and date and returns a flight list. The model reads this description and calls the function once with Gimpo, Jeju, and next Friday, and the site returns three flights as data. The model reads the results and picks the cheapest flight. The input fields and buttons were never touched; picking the cheapest flight took no screenshots and two model calls.",
	},
} as const;

function layout(w: number) {
	const bw = Math.min(w - 16, 520);
	const bx = (w - bw) / 2;
	const by = 32;
	const bh = 220;
	const cy = by + 26;
	const field = (i: number): Rect => ({ x: bx + 64, y: cy + 10 + i * 24, w: bw - 80, h: 18 });
	const button: Rect = { x: bx + bw - 16 - 70, y: cy + 82, w: 70, h: 20 };
	const card: Rect = { x: bx + 12, y: cy + 112, w: bw - 24, h: 72 };
	const rowY = by + bh + 58;
	const agent: Rect = { x: bx, y: rowY, w: 96, h: 92 };
	const data: Rect = { x: bx + 108, y: rowY, w: bw - 108, h: 92 };
	return { bx, by, bw, bh, cy, field, button, card, agent, data };
}

function dashed(ctx: CanvasRenderingContext2D, r: Rect, color: string, alpha: number) {
	if (alpha <= 0) return;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.setLineDash([5, 4]);
	roundRect(ctx, { x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 }, 10, undefined, color, 2);
	ctx.restore();
}

function makeScene(lang: Lang) {
	const T = LABELS[lang];
	const FLIGHTS = flights(lang);
	return (ctx: CanvasRenderingContext2D, w: number, rawT: number, dark: boolean) => {
		const t = Math.max(0, rawT);
		const c = palette(dark);
		const bg = pageBg(dark);
		const L = layout(w);
		const done = t >= DONE;
		const step = done ? UNTIL.length : UNTIL.findIndex((u) => t < u);
		const from = step === 0 ? 0 : UNTIL[step - 1];
		const p = done ? 1 : seg(t, from, UNTIL[step]);
		const calls = step >= 4 ? 2 : step >= 1 ? 1 : 0;
		const rowsShown = step > 3 ? 3 : step === 3 ? Math.floor(seg(p, 0.65, 1) * 3.99) : 0;
		const picked = step > 4 || (step === 4 && p >= 0.6);

		tally(ctx, c, w, 0, calls, lang);

		// 사람용 화면은 그대로 있지만 이번에는 쓰지 않는다
		browserFrame(ctx, c, bg, { x: L.bx, y: L.by, w: L.bw, h: L.bh }, lang);
		ctx.save();
		ctx.globalAlpha = 0.4;
		searchForm(ctx, c, bg, L.bx + 18, [0, 1, 2].map(L.field), L.button, [], false, lang);
		text(ctx, T.humanUi, L.bx + 18, L.button.y + L.button.h / 2, c.sub, `500 11px ${FONT}`);
		ctx.restore();

		// 에이전트용 기능 설명
		const k = L.card;
		const glow = step === 0 ? 0.5 + 0.5 * Math.sin(p * Math.PI * 3 - Math.PI / 2) : 0;
		const hit = step === 2 && p > 0.85;
		roundRect(ctx, k, 8, c.blueFill, c.blue, hit ? 2.5 : 1.5);
		if (glow > 0) {
			ctx.save();
			ctx.globalAlpha = glow * 0.6;
			roundRect(ctx, { x: k.x - 5, y: k.y - 5, w: k.w + 10, h: k.h + 10 }, 12, undefined, c.blue, 3);
			ctx.restore();
		}
		text(ctx, T.toolName, k.x + 12, k.y + 18, c.text, `700 13.5px ${FONT}`);
		ctx.font = `600 11px ${FONT}`;
		const tw = ctx.measureText(T.forAgents).width + 16;
		tag(ctx, T.forAgents, k.x + k.w - tw / 2 - 10, k.y + 18, c.blue, bg);
		text(ctx, T.input, k.x + 12, k.y + 41, c.sub, `500 11.5px ${FONT}`);
		text(ctx, T.inputValue, k.x + 92, k.y + 41, c.text, `500 12px ${FONT}`);
		text(ctx, T.returns, k.x + 12, k.y + 59, c.sub, `500 11.5px ${FONT}`);
		text(ctx, T.returnsValue, k.x + 92, k.y + 59, c.text, `500 12px ${FONT}`);

		// 기능과 에이전트를 잇는 통로
		const lx = L.agent.x + L.agent.w / 2;
		const top = k.y + k.h;
		const bottom = L.agent.y;
		ctx.save();
		ctx.strokeStyle = c.line;
		ctx.lineWidth = 1.5;
		ctx.setLineDash([4, 4]);
		ctx.beginPath();
		ctx.moveTo(lx, top);
		ctx.lineTo(lx, bottom);
		ctx.stroke();
		ctx.restore();
		if (step === 2) pill(ctx, w, lx, bottom - 10 - (bottom - top - 20) * p, T.call, c.blue, c.blueFill);
		if (step === 3 && p < 0.7) pill(ctx, w, lx, top + 10 + (bottom - top - 20) * (p / 0.7), T.returned, c.green, c.greenFill);

		// 에이전트
		const reading = step === 1 || step === 4;
		roundRect(ctx, L.agent, 10, c.boxFill, reading ? c.amber : c.boxStroke, reading ? 2 : 1.5);
		const status = reading ? `${T.reading}${".".repeat(1 + (Math.floor(t / 200) % 3))}` : picked ? T.picked : "";
		const ay = L.agent.y + L.agent.h / 2;
		text(ctx, T.agent, lx, status ? ay - 9 : ay, c.text, `700 13px ${FONT}`, "center");
		if (status) text(ctx, status, lx, ay + 11, reading ? c.amber : c.green, `600 11px ${FONT}`, "center");

		// 에이전트가 받은 데이터
		const d = L.data;
		roundRect(ctx, d, 10, c.boxFill, c.boxStroke, 1.5);
		text(ctx, rowsShown ? ROUTES[lang] : T.received, d.x + 10, d.y + 14, c.sub, `500 10.5px ${FONT}`);
		FLIGHTS.slice(0, rowsShown).forEach((f, i) => {
			const r: Rect = { x: d.x + 6, y: d.y + 25 + i * 21, w: d.w - 12, h: 19 };
			const sel = picked && i === CHEAPEST;
			if (sel) roundRect(ctx, r, 5, c.greenFill, c.green);
			text(ctx, f.time, r.x + 6, r.y + r.h / 2 + 0.5, c.text, `500 11.5px ${FONT}`);
			text(ctx, f.price, r.x + r.w - 6, r.y + r.h / 2 + 0.5, sel ? c.green : c.text, `600 11.5px ${FONT}`, "right");
		});

		// 모델이 읽는 대상
		if (step === 1) dashed(ctx, k, c.amber, seg(p, 0.1, 0.4));
		if (step === 4) dashed(ctx, d, c.amber, seg(p, 0.1, 0.4) * (1 - seg(p, 0.85, 1)));

		caption(ctx, c, done ? T.final : T.captions[step], w, HEIGHT - 26);
	};
}

// 언어별 drawScene을 모듈 수준에서 고정해 훅이 안정된 참조를 캡처하게 한다.
const SCENES = { ko: makeScene("ko"), en: makeScene("en") };

export default function ToolAgentDemo({ lang = "ko" }: { lang?: Lang }) {
	return <CanvasFigure height={HEIGHT} cycle={CYCLE} scene={SCENES[lang]} label={LABELS[lang].aria} />;
}

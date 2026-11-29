import { MONO } from "@/materials/aws-vpc-subnet-eni/canvas";
import { type Colors, FONT } from "@/materials/shared";

// 이 글의 데모들이 함께 쓰는 가상의 항공권 사이트와 그리기 함수.

export type Rect = { x: number; y: number; w: number; h: number };
export type Lang = "ko" | "en";

// 그림 속 항공편과 가격은 모두 가상의 값이다.
const TIMES = ["07:10 → 08:20", "08:05 → 09:15", "09:30 → 10:40"] as const;
const PRICES = { ko: ["71,000원", "58,000원", "64,000원"], en: ["₩71,000", "₩58,000", "₩64,000"] } as const;
export const flights = (lang: Lang = "ko") => TIMES.map((time, i) => ({ time, price: PRICES[lang][i] }));
export const FLIGHTS = flights("ko");
export const CHEAPEST = 1;
export const ROUTES: Record<Lang, string> = { ko: "김포 → 제주 · 다음 주 금요일", en: "Gimpo → Jeju · next Friday" };
export const ROUTE = ROUTES.ko;

const MOCK = {
	ko: {
		address: "air.example (가상의 사이트)",
		fields: ["출발", "도착", "날짜"],
		search: "검색",
		tally: (shots: number, calls: number) => `찍은 화면 ${shots}장 · 모델 호출 ${calls}번`,
	},
	en: {
		address: "air.example (fictional site)",
		fields: ["From", "To", "Date"],
		search: "Search",
		tally: (shots: number, calls: number) => `Screenshots: ${shots} · Model calls: ${calls}`,
	},
} as const;

export const pageBg = (dark: boolean) => (dark ? "rgb(13, 17, 23)" : "#ffffff");
export const center = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2];

export function roundRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number, fill?: string, stroke?: string, width = 1) {
	ctx.beginPath();
	ctx.roundRect(r.x, r.y, r.w, r.h, radius);
	if (fill) {
		ctx.fillStyle = fill;
		ctx.fill();
	}
	if (stroke) {
		ctx.strokeStyle = stroke;
		ctx.lineWidth = width;
		ctx.stroke();
	}
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, font: string, align: CanvasTextAlign = "left") {
	ctx.font = font;
	ctx.fillStyle = color;
	ctx.textAlign = align;
	ctx.textBaseline = "middle";
	ctx.fillText(s, x, y);
}

export function tag(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, color: string, fill: string, alpha = 1) {
	if (alpha <= 0) return;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.font = `600 11px ${FONT}`;
	const pw = ctx.measureText(label).width + 16;
	roundRect(ctx, { x: x - pw / 2, y: y - 10, w: pw, h: 20 }, 10, fill, color);
	text(ctx, label, x, y + 0.5, color, `600 11px ${FONT}`, "center");
	ctx.restore();
}

// 위쪽 집계. 두 데모가 같은 자리에 같은 모양으로 그려 서로 견줄 수 있게 한다.
export function tally(ctx: CanvasRenderingContext2D, c: Colors, w: number, shots: number, calls: number, lang: Lang = "ko") {
	text(ctx, MOCK[lang].tally(shots, calls), w / 2, 14, c.text, `600 12.5px ${FONT}`, "center");
}

// 브라우저 틀과 주소창을 그리고, 주소창 아래 내용이 시작하는 y를 돌려준다.
export function browserFrame(ctx: CanvasRenderingContext2D, c: Colors, bg: string, r: Rect, lang: Lang = "ko") {
	const top = r.y + 26;
	roundRect(ctx, r, 10, c.boxFill, c.boxStroke, 1.5);
	ctx.strokeStyle = c.boxStroke;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(r.x, top);
	ctx.lineTo(r.x + r.w, top);
	ctx.stroke();
	for (let i = 0; i < 3; i++) {
		ctx.beginPath();
		ctx.arc(r.x + 14 + i * 12, r.y + 13, 3.5, 0, Math.PI * 2);
		ctx.fillStyle = c.line;
		ctx.fill();
	}
	roundRect(ctx, { x: r.x + 56, y: r.y + 5, w: r.w - 72, h: 16 }, 8, bg, c.boxStroke);
	text(ctx, MOCK[lang].address, r.x + 66, r.y + 13.5, c.sub, `400 10.5px ${MONO}`);
	return top;
}

// 출발·도착·날짜 칸과 검색 버튼으로 된 사람용 검색 폼
export function searchForm(
	ctx: CanvasRenderingContext2D,
	c: Colors,
	bg: string,
	labelX: number,
	fields: readonly Rect[],
	button: Rect,
	values: readonly string[] = [],
	pressed = false,
	lang: Lang = "ko",
) {
	MOCK[lang].fields.forEach((label, i) => {
		const f = fields[i];
		const size = Math.min(12.5, f.h * 0.45);
		text(ctx, label, labelX, f.y + f.h / 2, c.sub, `500 ${f.h >= 24 ? 12 : 10.5}px ${FONT}`);
		roundRect(ctx, f, 6, bg, c.boxStroke);
		if (values[i]) text(ctx, values[i], f.x + 10, f.y + f.h / 2 + 0.5, c.text, `500 ${size}px ${FONT}`);
	});
	const size = Math.min(12.5, button.h * 0.45);
	roundRect(ctx, button, 6, pressed ? c.blue : c.blueFill, c.blue);
	text(ctx, MOCK[lang].search, button.x + button.w / 2, button.y + button.h / 2 + 0.5, pressed ? bg : c.blue, `600 ${size}px ${FONT}`, "center");
}

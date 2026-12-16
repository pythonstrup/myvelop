import type { ReactNode } from "react";

// 확률 지도를 0.3으로 이진화하는 과정을 가로 6점 × 세로 4점 예시로 보여 주는 정적 SVG.
// ① 입력 이미지 → ② 점마다 글자일 확률(확률 지도 P) → ③ 0.3보다 크면 글자(■), 아니면 빈 곳(·) → ④ 붙은 글자 점을 묶은 상자.
// 숫자는 설명을 위해 지어낸 값이다. client 디렉티브 없이 SSR로만 렌더링한다.
const P = [
	[0.0, 0.1, 0.0, 0.1, 0.0, 0.0],
	[0.1, 0.8, 0.9, 0.7, 0.2, 0.0],
	[0.2, 0.9, 0.6, 0.8, 0.1, 0.0],
	[0.0, 0.1, 0.2, 0.1, 0.0, 0.0],
];
const THRESHOLD = 0.3;

const C = 34;
const GW = C * 6;
const GH = C * 4;
const X = [20, 256];
const Y = [34, 250];

const LABELS = {
	titles: ["① 입력 이미지", "② 확률 지도 P", "③ 0.3보다 크면 글자", "④ 붙은 글자 점을 묶어 상자"],
	captions: [
		["작은 이미지를 가로 6점,", "세로 4점으로 나눈 예"],
		["점마다 글자일 확률", "1에 가까울수록 글자"],
		["0.3보다 크면 ■ 글자", "아니면 · 빈 곳"],
		["이 상자가 검출 결과다", "상자 안은 인식기가 읽는다"],
	],
	glyph: "가",
	aria: "확률 지도를 0.3으로 이진화하는 예. 글자 하나가 있는 작은 이미지를 가로 6점, 세로 4점으로 나누고, 점마다 글자일 확률을 0에서 1 사이 숫자로 적는다. 가운데 여섯 점은 0.6에서 0.9이고 나머지는 0.2 이하다. 0.3보다 큰 여섯 점만 글자로 남기고 나머지는 빈 곳으로 지운 뒤, 서로 붙은 글자 점 여섯 개를 상자 하나로 묶는다.",
};

const cells = (x0: number, y0: number, draw: (p: number, x: number, y: number) => ReactNode) =>
	P.flatMap((row, r) => row.map((p, c) => <g key={`${r}-${c}`}>{draw(p, x0 + c * C, y0 + r * C)}</g>));

function Panel({ i, children }: { i: number; children: ReactNode }) {
	const x0 = X[i % 2];
	const y0 = Y[Math.floor(i / 2)];
	return (
		<g>
			<text x={x0} y={y0 - 12} fontSize="13" fontWeight="700" fill={i === 2 ? "var(--accent)" : "var(--foreground)"}>
				{LABELS.titles[i]}
			</text>
			{children}
			{LABELS.captions[i].map((line, j) => (
				<text key={line} x={x0} y={y0 + GH + 22 + j * 17} fontSize="12" fill={j ? "var(--muted-foreground)" : "var(--foreground)"}>
					{line}
				</text>
			))}
		</g>
	);
}

// ③·④에 쓰는 이진화 결과 칸
const binary = (p: number, x: number, y: number) =>
	p > THRESHOLD ? (
		<rect x={x} y={y} width={C} height={C} fill="var(--accent)" stroke="var(--background)" strokeWidth="1.5" />
	) : (
		<>
			<rect x={x} y={y} width={C} height={C} fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.35" />
			<circle cx={x + C / 2} cy={y + C / 2} r="2" fill="var(--muted-foreground)" />
		</>
	);

export default function BinarizeGridDiagram() {
	return (
		<svg viewBox="0 0 480 448" role="img" aria-label={LABELS.aria} style={{ display: "block", maxWidth: 480, margin: "2rem auto" }}>
			{/* ① 입력 이미지: 글자 위에 점 경계를 점선으로 */}
			<Panel i={0}>
				<rect x={X[0]} y={Y[0]} width={GW} height={GH} fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.6" />
				<text x={X[0] + 2.5 * C} y={Y[0] + 3 * C + 2} textAnchor="middle" fontSize="104" fontWeight="700" fill="var(--foreground)">
					{LABELS.glyph}
				</text>
				{[1, 2, 3, 4, 5].map((c) => (
					<line key={`v${c}`} x1={X[0] + c * C} y1={Y[0]} x2={X[0] + c * C} y2={Y[0] + GH} stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeDasharray="3 3" />
				))}
				{[1, 2, 3].map((r) => (
					<line key={`h${r}`} x1={X[0]} y1={Y[0] + r * C} x2={X[0] + GW} y2={Y[0] + r * C} stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeDasharray="3 3" />
				))}
			</Panel>

			{/* ② 확률 지도: 숫자가 클수록 진하게 */}
			<Panel i={1}>
				{cells(X[1], Y[0], (p, x, y) => (
					<>
						<rect x={x} y={y} width={C} height={C} fill="var(--accent)" fillOpacity={p} stroke="rgb(var(--gray))" strokeOpacity="0.35" />
						<text x={x + C / 2} y={y + C / 2 + 4.5} textAnchor="middle" fontSize="12.5" fontWeight="600" fontFamily="ui-monospace, monospace" fill={p > 0.5 ? "var(--background)" : "var(--foreground)"}>
							{p.toFixed(1)}
						</text>
					</>
				))}
			</Panel>

			<Panel i={2}>{cells(X[0], Y[1], binary)}</Panel>

			{/* ④ 붙어 있는 글자 점(가운데 2줄 × 3칸)을 둘러싼 상자 */}
			<Panel i={3}>
				{cells(X[1], Y[1], binary)}
				<rect x={X[1] + C - 6} y={Y[1] + C - 6} width={3 * C + 12} height={2 * C + 12} rx="3" fill="none" stroke="var(--foreground)" strokeWidth="2.5" />
			</Panel>

			{/* ①→②, ③→④ */}
			{Y.map((y) => (
				<path key={y} d={`M${X[0] + GW + 6},${y + GH / 2} H${X[1] - 8} m-6,-5 l6,5 l-6,5`} fill="none" stroke="var(--muted-foreground)" strokeWidth="1.6" />
			))}
		</svg>
	);
}

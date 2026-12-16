// 가중치가 하나뿐인 지어낸 모델로 학습의 한 걸음을 보여 주는 정적 SVG.
// 결과 = 1.2 × w, 정답 1, 손실 = (1 − 결과)². w = 0.50에서 0.01 올려 본 손실 변화로 기울기 약 −0.95를 구하고,
// 학습률 0.1을 곱한 0.095만큼 w를 늘려 0.595로 고친다. client 디렉티브 없이 SSR로만 렌더링한다.
const loss = (w: number) => (1 - 1.2 * w) ** 2;
const W0 = 0.5;
const SLOPE = -0.95;
const W1 = W0 - 0.1 * SLOPE;
const W_MIN = 1 / 1.2;

const W_LO = 0.3;
const W_HI = 1.0;
const L_HI = 0.42;
const xOf = (w: number) => 60 + ((w - W_LO) / (W_HI - W_LO)) * 380;
const yOf = (l: number) => 250 - (l / L_HI) * 200;

const LABELS = {
	title: "가중치가 하나뿐인 모델의 한 걸음 (지어낸 예)",
	xAxis: "가중치 w",
	yAxis: "손실",
	now: `지금 · w ${W0.toFixed(2)}, 손실 ${loss(W0).toFixed(3)}`,
	after: `고친 뒤 · w ${W1.toFixed(3)}, 손실 ${loss(W1).toFixed(3)}`,
	slope: ["점선은 w 0.50 자리의 기울기", "약 −0.95 · w를 늘리면 손실이 준다"],
	min: "손실이 가장 작은 곳",
	move: "학습률 0.1 × 0.95 = 0.095만큼 늘린다",
	aria: "가중치 w에 따라 손실이 바뀌는 곡선. w가 0.50일 때 손실은 0.160이고, 그 자리의 기울기는 약 −0.95라서 w를 늘리면 손실이 준다. 학습률 0.1을 곱한 0.095만큼 w를 늘려 0.595로 고치면 손실이 0.082로 줄어든다. 손실이 가장 작은 곳은 w가 약 0.83일 때다.",
};

const curve = Array.from({ length: 71 }, (_, i) => W_LO + i * 0.01)
	.map((w, i) => `${i ? "L" : "M"}${xOf(w).toFixed(1)},${yOf(loss(w)).toFixed(1)}`)
	.join("");
const tangent = [0.4, 0.62].map((w) => [xOf(w), yOf(loss(W0) + SLOPE * (w - W0))]);

export default function GradientStepDiagram() {
	const t = LABELS;
	const a = [xOf(W0), yOf(loss(W0))];
	const b = [xOf(W1), yOf(loss(W1))];

	return (
		<svg viewBox="0 0 480 316" role="img" aria-label={t.aria} style={{ display: "block", maxWidth: 480, margin: "2rem auto" }}>
			<text x="20" y="20" fontSize="12.5" fontWeight="600" fill="var(--muted-foreground)">
				{t.title}
			</text>

			{/* 축 */}
			<line x1="60" y1="250" x2="446" y2="250" stroke="rgb(var(--gray))" strokeOpacity="0.6" />
			<line x1="60" y1="40" x2="60" y2="250" stroke="rgb(var(--gray))" strokeOpacity="0.6" />
			<text x="446" y="266" textAnchor="end" fontSize="12" fill="var(--muted-foreground)">
				{t.xAxis}
			</text>
			<text x="52" y="50" textAnchor="end" fontSize="12" fill="var(--muted-foreground)">
				{t.yAxis}
			</text>

			<path d={curve} fill="none" stroke="var(--foreground)" strokeWidth="2.5" />
			<line x1={tangent[0][0]} y1={tangent[0][1]} x2={tangent[1][0]} y2={tangent[1][1]} stroke="var(--accent)" strokeWidth="2" strokeDasharray="6 4" />

			{/* 지금 자리와 고친 자리, 축까지 내린 점선 */}
			{[a, b].map(([x, y]) => (
				<line key={x} x1={x} y1={y} x2={x} y2={250} stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeDasharray="2 3" />
			))}
			<circle cx={a[0]} cy={a[1]} r="5.5" fill="var(--foreground)" stroke="var(--background)" strokeWidth="1.5" />
			<circle cx={b[0]} cy={b[1]} r="5.5" fill="var(--accent)" stroke="var(--background)" strokeWidth="1.5" />
			<circle cx={xOf(W_MIN)} cy={yOf(0)} r="3.5" fill="var(--muted-foreground)" />
			<text x={a[0]} y="266" textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{W0.toFixed(2)}
			</text>
			<text x={b[0]} y="266" textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{W1.toFixed(3)}
			</text>

			<text x={a[0] + 12} y={a[1] - 24} fontSize="12.5" fontWeight="700" fill="var(--foreground)">
				{t.now}
			</text>
			<text x={b[0] + 12} y={b[1] - 8} fontSize="12.5" fontWeight="700" fill="var(--accent)">
				{t.after}
			</text>
			<text x={xOf(W_MIN)} y={yOf(0) - 12} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{t.min}
			</text>
			<text x="250" y="70" fontSize="12" fill="var(--muted-foreground)">
				{t.slope[0]}
			</text>
			<text x="250" y="88" fontSize="12.5" fontWeight="700" fill="var(--accent)">
				{t.slope[1]}
			</text>

			{/* 한 걸음: 0.50 → 0.595 */}
			<path d={`M${a[0]},282 H${b[0] - 2} m-6,-5 l6,5 l-6,5`} fill="none" stroke="var(--accent)" strokeWidth="2" />
			<text x={(a[0] + b[0]) / 2} y="302" textAnchor="middle" fontSize="12" fill="var(--foreground)">
				{t.move}
			</text>
		</svg>
	);
}

// 집계 표에 실패율을 비율로 남겼을 때와 건수로 남겼을 때, 이틀을 합친 값이 갈리는 그림.
// 왼쪽: 날짜마다 실패율만 있어 더할 수 없으므로 비율을 평균하게 되고 5.5%가 나온다(틀림).
// 오른쪽: 보낸 건수와 실패 건수를 남겨 이틀을 더한 뒤 읽을 때 나누면 1.9%다(맞음).
// 건수는 가정한 값이다. 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		titles: ["비율만 남긴 표", "건수를 남긴 표"],
		ratioCols: ["날짜", "실패율"],
		countCols: ["날짜", "보낸 건수", "실패 건수"],
		days: ["첫날", "다음 날", "이틀"],
		noSum: "더할 수 없다",
		ops: ["비율을 평균한다", "읽을 때 나눈다"],
		notes: [
			["100건과 900건을", "같은 무게로 섞었다"],
			["보낸 건수만큼", "무게가 실린다"],
		],
		caption: "건수는 가정한 값이다.",
		aria: "표에 무엇을 남겼느냐로 이틀을 합친 실패율이 달라지는 그림. 왼쪽 비율만 남긴 표에는 날짜마다 실패율만 있어 첫날 10%, 다음 날 1%다. 비율은 더할 수 없어서 이틀을 합치려면 평균할 수밖에 없고, (10% + 1%) ÷ 2로 5.5%가 나온다. 100건인 날과 900건인 날을 같은 무게로 섞은 틀린 값이다. 오른쪽 건수를 남긴 표에는 날짜마다 보낸 건수와 실패 건수가 있어 첫날 100건 중 10건, 다음 날 900건 중 9건이 실패했다. 이틀을 더하면 보낸 1,000건, 실패 19건이고, 읽을 때 19 ÷ 1,000으로 나누면 1.9%다. 날마다 보낸 건수만큼 무게가 실린 맞는 값이다. 건수는 가정한 값이다.",
	},
	en: {
		titles: ["Table that keeps ratios", "Table that keeps counts"],
		ratioCols: ["day", "failure rate"],
		countCols: ["day", "sent", "failed"],
		days: ["Day 1", "Day 2", "Both days"],
		noSum: "can't be added",
		ops: ["average the ratios", "divide when reading"],
		notes: [
			["weighs 100 sends", "the same as 900"],
			["each day weighs", "as much as it sent"],
		],
		caption: "The counts are hypothetical.",
		aria: "The failure rate over two days comes out differently depending on what the table keeps. On the left, the table that keeps ratios holds only a failure rate per day, 10% on Day 1 and 1% on Day 2. Ratios can't be added, so combining the two days leaves only averaging them, and (10% + 1%) ÷ 2 gives 5.5%, a wrong value that weighs a day of 100 sends the same as a day of 900. On the right, the table that keeps counts holds sends and failures per day: 10 of 100 failed on Day 1 and 9 of 900 on Day 2. Adding both days gives 1,000 sent and 19 failed, and dividing when reading, 19 ÷ 1,000, gives 1.9%, the correct value in which each day weighs as much as it sent. The counts are hypothetical.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 480;
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

const PANELS = [
	{ x: 8, w: 228, tone: "var(--destructive)" },
	{ x: 244, w: 228, tone: "var(--accent)" },
] as const;
const RATIO_W = [88, 140];
const COUNT_W = [68, 80, 80];

const TABLE_Y = 30;
const ROW_H = 22;
const SUM_Y = TABLE_Y + ROW_H * 3;
const TABLE_END = TABLE_Y + ROW_H * 4;

const ARROW_DX = 22;
const ARROW_Y1 = TABLE_END + 4;
const ARROW_Y2 = TABLE_END + 32;

const R_Y = TABLE_END + 38;
const R_H = 74;
const H = R_Y + R_H + 30;

// 가정한 값: 첫날 100건 중 10건, 다음 날 900건 중 9건이 실패했다.
const RATIO_ROWS = [["10%"], ["1%"]];
const COUNT_ROWS = [
	["100", "10"],
	["900", "9"],
];
const COUNT_SUM = ["1,000", "19"];

const cell = {
	stroke: "rgb(var(--gray))",
	strokeOpacity: 0.35,
} as const;

function DataTable({
	x,
	widths,
	head,
	days,
	rows,
	sum,
	tone,
	sumMono,
}: {
	x: number;
	widths: readonly number[];
	head: readonly string[];
	days: readonly string[];
	rows: readonly (readonly string[])[];
	sum: readonly string[];
	tone: string;
	sumMono: boolean;
}) {
	const xs = widths.map((_, i) => x + widths.slice(0, i).reduce((a, b) => a + b, 0));
	const mid = (i: number) => xs[i] + widths[i] / 2;
	const total = widths.reduce((a, b) => a + b, 0);
	return (
		<g fontSize="11">
			{head.map((h, i) => (
				<g key={h}>
					<rect x={xs[i]} y={TABLE_Y} width={widths[i]} height={ROW_H} fill="var(--secondary)" {...cell} />
					<text x={mid(i)} y={TABLE_Y + 15} textAnchor="middle" fontWeight="700" fill="var(--foreground)">
						{h}
					</text>
				</g>
			))}
			{rows.map((row, r) => {
				const y = TABLE_Y + ROW_H * (r + 1);
				return (
					<g key={days[r]}>
						{[days[r], ...row].map((v, i) => (
							<g key={i}>
								<rect x={xs[i]} y={y} width={widths[i]} height={ROW_H} fill="var(--background)" {...cell} />
								<text x={mid(i)} y={y + 15} textAnchor="middle" fontFamily={i > 0 ? MONO : undefined} fill="var(--foreground)">
									{v}
								</text>
							</g>
						))}
					</g>
				);
			})}

			{/* 이틀을 합친 줄 */}
			{[days[2], ...sum].map((v, i) => (
				<g key={i}>
					<rect x={xs[i]} y={SUM_Y} width={widths[i]} height={ROW_H} fill={tone} fillOpacity="0.12" {...cell} />
					<text x={mid(i)} y={SUM_Y + 15} textAnchor="middle" fontFamily={i > 0 && sumMono ? MONO : undefined} fontWeight="600" fill={i > 0 ? tone : "var(--foreground)"}>
						{v}
					</text>
				</g>
			))}
			<line x1={x} y1={SUM_Y} x2={x + total} y2={SUM_Y} stroke="rgb(var(--gray))" strokeOpacity="0.8" strokeWidth="1.5" />
		</g>
	);
}

function Result({
	x,
	w,
	tone,
	formula,
	value,
	note,
	ok,
}: {
	x: number;
	w: number;
	tone: string;
	formula: string;
	value: string;
	note: readonly string[];
	ok: boolean;
}) {
	const cx = x + w - 20;
	const cy = R_Y + 18;
	return (
		<g>
			<rect x={x} y={R_Y} width={w} height={R_H} rx="8" fill="var(--secondary)" stroke={tone} strokeOpacity="0.6" strokeWidth="1.5" />
			<text x={x + 14} y={R_Y + 22} fontFamily={MONO} fontSize="11.5" fill="var(--foreground)">
				{formula}
			</text>
			<circle cx={cx} cy={cy} r="9" fill={tone} />
			<path
				d={ok ? `M ${cx - 4} ${cy} L ${cx - 1} ${cy + 3} L ${cx + 4.5} ${cy - 3.5}` : `M ${cx - 3.5} ${cy - 3.5} L ${cx + 3.5} ${cy + 3.5} M ${cx + 3.5} ${cy - 3.5} L ${cx - 3.5} ${cy + 3.5}`}
				fill="none"
				stroke="var(--background)"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<text x={x + 14} y={R_Y + 58} fontSize="22" fontWeight="700" fill={tone}>
				{value}
			</text>
			{note.map((line, k) => (
				<text key={line} x={x + 84} y={R_Y + 46 + k * 15} fontSize="11" fill="var(--muted-foreground)">
					{line}
				</text>
			))}
		</g>
	);
}

export default function RatioSumDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const [left, right] = PANELS;
	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "1.75rem auto" }}>
			<defs>
				<marker id="rs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 표 이름과 색 띠: 왼쪽은 틀리는 쪽, 오른쪽은 맞는 쪽 */}
			{PANELS.map((p, i) => (
				<g key={p.x}>
					<text x={p.x + p.w / 2} y={TABLE_Y - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill={p.tone}>
						{T.titles[i]}
					</text>
					<line x1={p.x} y1={TABLE_Y - 6} x2={p.x + p.w} y2={TABLE_Y - 6} stroke={p.tone} strokeOpacity="0.6" strokeWidth="1.5" />
				</g>
			))}

			{/* 왼쪽: 날짜마다 실패율만 남겼다 */}
			<DataTable x={left.x} widths={RATIO_W} head={T.ratioCols} days={T.days} rows={RATIO_ROWS} sum={[T.noSum]} tone={left.tone} sumMono={false} />

			{/* 오른쪽: 보낸 건수와 실패 건수를 남겼다 */}
			<DataTable x={right.x} widths={COUNT_W} head={T.countCols} days={T.days} rows={COUNT_ROWS} sum={COUNT_SUM} tone={right.tone} sumMono />

			{/* 합치는 방법 */}
			{PANELS.map((p, i) => (
				<g key={p.x}>
					<line x1={p.x + ARROW_DX} y1={ARROW_Y1} x2={p.x + ARROW_DX} y2={ARROW_Y2} stroke="rgb(var(--gray))" strokeOpacity="0.7" strokeWidth="1.4" markerEnd="url(#rs-arrow)" />
					<text x={p.x + ARROW_DX + 12} y={ARROW_Y1 + 18} fontSize="11.5" fontWeight="600" fill="var(--foreground)">
						{T.ops[i]}
					</text>
				</g>
			))}

			{/* 아래: 이틀을 합친 실패율 */}
			<Result x={left.x} w={left.w} tone={left.tone} formula="(10% + 1%) ÷ 2" value="5.5%" note={T.notes[0]} ok={false} />
			<Result x={right.x} w={right.w} tone={right.tone} formula="19 ÷ 1,000" value="1.9%" note={T.notes[1]} ok />

			<text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption}
			</text>
		</svg>
	);
}
